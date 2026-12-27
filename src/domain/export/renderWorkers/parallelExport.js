import platform from '../../../shared/platformAdapter.js';
import { flushBeforeExit } from '../../../lifecycle.js';
import * as progress from '../../../ui/systems/progressSystem.js';
import { createExporter, getExporter, runExporters } from '../exporterManager.js';
import { exportingMessage, partReporter, progressReporter } from '../exporterDag.js';
import { selectedExportCards } from '../exportSelection.js';
import { chooseRenderWorkerCount } from './renderWorkerCount.js';
import { loadExportPreferences } from './exportPreferences.js';

const L = localize('export-manager');

// Cards per job. Small jobs keep the windows evenly busy to the end; each job
// also renders its cards together, so they bound the memory a window uses.
const CARDS_PER_JOB = 6;

/**
 * @typedef RenderJob
 * @property {string} exportId - Identifies the export the job is part of.
 * @property {string} gameId
 * @property {string} filePath - The project file.
 * @property {Array<ExporterParams>} params - The exporters to run.
 * @property {Array<string>} cards - Base names of the cards to export.
 * @property {boolean} sharedOutputs - Whether the job saves the outputs the
 * export has once, such as a card back.
 * @property {object} exportInfo - The cards' export info.
 */

function dependencyIds(id) {
    return Object.keys(getExporter(id).dependencies ?? {});
}

function withDependencies(ids) {
    const found = new Set();
    const visit = id => {
        if (found.has(id)) return;
        found.add(id);
        dependencyIds(id).forEach(visit);
    };
    ids.forEach(visit);
    return found;
}

/**
 * Splits the exporters into those that can be split by card between windows
 * and those that run once in the main window. An exporter can be split when it
 * says so (parallel in exporter.json), no other exporter uses its outputs, and
 * the exporters it uses are internal ones that save nothing (card sheets).
 *
 * @param {Array<ExporterParams>} params
 * @returns {{split: Array<ExporterParams>, roots: Array<string>,
 *   local: Array<ExporterParams>}|null} null when nothing can be split.
 */
export function splitExporterParams(params) {
    const used = new Set(params.flatMap(({ id }) => dependencyIds(id)));
    const roots = params.map(({ id }) => id).filter(id => {
        if (!getExporter(id).parallel || used.has(id)) return false;
        return dependencyIds(id).every(dependency => getExporter(dependency).internal);
    });
    if (roots.length === 0) return null;
    const splitIds = withDependencies(roots);
    const localRoots = params.map(({ id }) => id).filter(id => !splitIds.has(id));
    const localIds = withDependencies(localRoots);
    return {
        roots,
        split: params.filter(({ id }) => splitIds.has(id)),
        local: params.filter(({ id }) => localIds.has(id))
    };
}

async function countFaces(params, cards, roots) {
    const sheetParams = params.find(({ id }) => id === 'CardSheetExporter');
    if (!sheetParams) return cards.length * roots.length;
    const sheets = await createExporter(sheetParams);
    return sheets.countFaces(cards) * roots.length;
}

function chunk(cards) {
    const jobs = [];
    for (let start = 0; start < cards.length; start += CARDS_PER_JOB)
        jobs.push(cards.slice(start, start + CARDS_PER_JOB));
    return jobs;
}

async function workerCount(faces) {
    const [{ renderWorkers }, resources] = await Promise.all([
        loadExportPreferences(),
        platform.getSystemResources()
    ]);
    return chooseRenderWorkerCount({ setting: renderWorkers, faces, ...resources });
}

function exportInfoFor(cards) {
    const { exportInfo } = activeProject;
    const entries = cards.map(({ baseName }) => [baseName, exportInfo[baseName]]);
    return Object.fromEntries(entries.filter(([, info]) => info));
}

class ParallelExport {
    failure = null;

    constructor(params, cards, signal) {
        Object.assign(this, { params, signal });
        this.queue = chunk(cards);
        this.firstPart = this.queue[0];
        this.exportId = crypto.randomUUID();
    }

    get stopped() {
        return Boolean(this.failure) || this.signal.aborted;
    }

    job(cards) {
        return {
            exportId: this.exportId,
            gameId: activeGame.id,
            filePath: activeProject.filePath,
            params: this.params,
            cards: cards.map(card => card.baseName),
            sharedOutputs: cards === this.firstPart,
            exportInfo: exportInfoFor(cards)
        };
    }

    runHere(cards) {
        return runExporters(this.params, this.signal, {
            cards,
            sharedOutputs: cards === this.firstPart,
            reporter: partReporter({
                count: value => progress.increment(value),
                saved: progressReporter.saved
            })
        });
    }

    // The main window renders too, until no cards are left.
    async renderHere() {
        while (this.queue.length > 0 && !this.stopped) {
            try {
                await this.runHere(this.queue.shift());
            } catch (error) {
                this.failure ??= error;
                void platform.closeRenderWorkers();
            }
        }
    }

    async runInWorker(slot, cards) {
        const { exportInfo } = await platform.runRenderJob(slot, this.job(cards));
        Object.assign(activeProject.exportInfo, exportInfo);
    }

    // A worker that fails gives its cards back, and the main window renders
    // them. If they can't be rendered there either, the export fails there.
    async renderInWorker(slot) {
        while (this.queue.length > 0 && !this.stopped) {
            const cards = this.queue.shift();
            const failure = await this.runInWorker(slot, cards).catch(error => error);
            if (!failure) continue;
            this.queue.unshift(cards);
            if (this.stopped) return;
            log('export').warn(`Render worker ${slot} stopped:`, failure);
            return;
        }
    }

    async run(workers) {
        const unsubscribe = platform.onRenderProgress(({ value }) => {
            if (value.count) progress.increment(value.count);
            if (value.saved) progressReporter.saved(value.saved, value.unchanged);
        });
        const abort = () => { void platform.closeRenderWorkers(); };
        this.signal.addEventListener('abort', abort);
        try {
            const slots = Array.from({ length: workers }, (_, slot) => slot);
            await Promise.all([
                this.renderHere(),
                ...slots.map(slot => this.renderInWorker(slot))
            ]);
            // Cards that a worker gave back after the main window had finished
            await this.renderHere();
        } finally {
            this.signal.removeEventListener('abort', abort);
            unsubscribe();
        }
        this.signal.throwIfAborted();
        if (this.failure) throw this.failure;
    }
}

/**
 * Runs the exporters that can be split by card in hidden render windows as
 * well as the main window, then runs any others in the main window. Does
 * nothing when no exporter can be split, the platform has no render workers,
 * or the export is too small to use any.
 *
 * @param {Array<ExporterParams>} params
 * @param {AbortSignal} signal
 * @returns {Promise<boolean>} Whether the export ran.
 */
export async function runParallelExport(params, signal) {
    if (!platform.canUseRenderWorkers) return false;
    const groups = splitExporterParams(params);
    if (!groups) return false;
    const cards = selectedExportCards();
    const faces = await countFaces(groups.split, cards, groups.roots);
    const workers = await workerCount(faces);
    if (workers < 1) return false;

    // The workers read the project from disk
    await flushBeforeExit();
    log('export').info(`Exporting ${faces} faces with ${workers} render workers`);
    const labels = groups.roots.map(id => getExporter(id).label ?? id);
    progress.setStatus(exportingMessage(labels, workers + 1));
    // Until the first card is saved: the windows take a few seconds to start
    progress.setOperation(L`Starting render windows…`);
    progress.setMax(faces);
    await new ParallelExport(groups.split, cards, signal).run(workers);
    if (groups.local.length > 0) await runExporters(groups.local, signal);
    return true;
}
