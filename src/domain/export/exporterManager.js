import { readExtensionDirectories } from '../../shared/extensionManager.js';
import { feedTheDag, walkTheDag } from './exporterDag.js';
import { resolveExporterConfig } from './resolveExporterConfig.js';
import { registerAction } from '../../ui/systems/actionSystem.js';
import { openModal } from '../../ui/modals/modalManager.js';
import * as progress from '../../ui/systems/progressSystem.js';
import { runParallelExport } from './renderWorkers/parallelExport.js';

const L = localize('export-manager');
const report = createReporter({
    unit: 'ExporterManager',
    label: 'Export System'
});

const exporters = [];
let exportInProgress = false;

const NO_EXPORTER_FORM_HTML = (
    `<div class="exporter-no-options">
        ${L`This exporter has no settings.`}
    </div>`
);

export async function loadExporters() {
    const exporterFolders = await readExtensionDirectories('exporters');
    for (const exporterFolder of exporterFolders) {
        log('startup').debug('Reading exporter:', exporterFolder.url());
        if (!await exporterFolder.exists('exporter.json')) continue;
        const exporter = await exporterFolder.readJson('exporter.json');
        exporter.path = exporterFolder.url().slice(1);
        exporter.directory = exporterFolder;
        exporter.form = await exporterFolder.exists('form.html')
            ? await exporterFolder.readText('form.html') : NO_EXPORTER_FORM_HTML;
        exporters.push(exporter);
    }
}

export function addNativeExporter(exporter) {
    exporter.native = true;
    exporter.form ??= NO_EXPORTER_FORM_HTML;
    exporters.push(exporter);
}

export async function loadExporter(exporterMetadata) {
    if (exporterMetadata.ExporterClass)
        return exporterMetadata.ExporterClass;

    const mainPath = exporterMetadata.directory.url('main.js');
    return exporterMetadata.ExporterClass = (await import(mainPath)).default;
}

export function hasExporter(id) {
    return exporters.some(exporter => exporter.id === id);
}

export function getExporter(id) {
    const exporter = exporters.find(exporter => exporter.id === id);
    if (!exporter)
        throw new Error(`Exporter ${id} not found`);
    return exporter;
}

/**
 * Returns the exporters users can add to a project, excluding internal exporters.
 *
 * @returns {Array<CardMagicianExporter>}
 */
export function getLoadedExporters() {
    return exporters.filter(e => !e.internal);
}

/**
 * @typedef ExporterParams
 * @property {string} id - The id of the exporter to run.
 * @property {object} config - The configuration options to pass to the exporter.
 */

/**
 * Loads and creates an exporter module.
 *
 * @param {ExporterParams} params
 * @returns {Promise<CardMagicianExporter>}
 */
export async function createExporter(params) {
    const exporterMetadata = getExporter(params.id);
    const ExporterModule = await loadExporter(exporterMetadata);
    const resolvedConfig = resolveExporterConfig(
        ExporterModule,
        params.config,
        window.activeProject
    );
    return new ExporterModule(resolvedConfig, exporterMetadata);
}

/**
 * Runs a collection of exporters.
 *
 * @param {Array<ExporterParams>} exporterParams - Array of parameters corresponding to
 * the exporters to run. Must include all required exporters, if an exporter is required
 * due to a dependency but isn't present in this array, an error will be thrown.
 * @param {AbortSignal} [signal] - Cancels at the next export checkpoint.
 * @param {object} [options]
 * @param {Array<CardMagicianCard>} [options.cards] - Exports only these cards
 * instead of the cards the user selected, as one part of a larger export. The
 * caller then sets the progress maximum.
 * @param {boolean} [options.sharedOutputs] - Whether this export saves the
 * outputs an export has once, such as a card back. Defaults to true; false for
 * every part of a split export but the first.
 * @param {ExportReporter} [options.reporter] - Reports the export's progress;
 * shows it in the progress modal by default.
 * @returns {Promise<void>}
 */
export async function runExporters(exporterParams, signal, options = {}) {
    const { cards = null, sharedOutputs = true, reporter } = options;
    signal?.throwIfAborted();
    const exporters = await Promise.all(
        exporterParams.map(params => createExporter(params))
    );
    signal?.throwIfAborted();
    for (const exporter of exporters) {
        exporter.signal = signal ?? null;
        exporter.exportCards = cards;
        exporter.savesSharedOutputs = sharedOutputs;
    }
    await Promise.all(exporters.map(exporter => exporter.prepare()));
    signal?.throwIfAborted();
    const dagFootNodes = feedTheDag(exporters, { reportMax: !cards });
    await walkTheDag(dagFootNodes, signal, { reporter });
}

function addDependencyParams(exporterId, set, params) {
    const exporter = getExporter(exporterId);
    if (!exporter.dependencies) return;
    for (const id of Object.keys(exporter.dependencies)) {
        if (Object.hasOwn(params, id)) continue;
        params[id] = { id, config: set.export[id] };
        addDependencyParams(id, set, params);
    }
}

function targetExporterConfigs(targetExporterId) {
    if (targetExporterId === 'all') {
        return Object.entries(activeProject.export)
            .filter(([id]) => hasExporter(id));
    }
    if (!hasExporter(targetExporterId)) return [];
    return [[targetExporterId, activeProject.export[targetExporterId]]];
}

export function gatherExporterParams(targetExporterId) {
    const params = {};
    for (const [id, config] of targetExporterConfigs(targetExporterId)) {
        addDependencyParams(id, activeProject, params);
        params[id] ??= { id, config };
    }
    return Object.values(params);
}

async function exportWith(params, signal) {
    if (await runParallelExport(params, signal)) return;
    await runExporters(params, signal);
}

export async function runExport(exporterId) {
    if (exportInProgress) return false;
    if (!activeProject.folderPath) {
        await dialog.alert(L`Project must be saved before exporting.`);
        return false;
    }
    const controller = new AbortController();
    const { signal } = controller;
    exportInProgress = true;
    try {
        openModal('cm-progress-modal', {
            title: L`Exporting...`,
            capturesHotkeys: true,
            cancelCallback: () => controller.abort()
        });
        progress.setStatus(L`Preparing export`);
        const params = gatherExporterParams(exporterId);
        if (Object.keys(params).length === 0) {
            progress.setTitle('Exporter not found.');
            progress.onError(new Error(`Could not export ${exporterId}`));
            return false;
        }
        await exportWith(params, signal).catch(error => {
            if (!signal.aborted || error !== signal.reason) throw error;
        });
        if (!signal.aborted) progress.setStatus(L`Saving export info`);
        await activeProject.saveExportInfo();
        if (signal.aborted) {
            progress.cancelled(L`Export cancelled`);
            return false;
        }
        progress.setTitle(L`Export Complete`);
        progress.complete();
        return true;
    } catch (error) {
        progress.setTitle(L`Export failed`);
        progress.onError(error);
        report('runExport', error, [exporterId, exporters]);
        log('user').error(`Error during export`, error);
        return false;
    } finally {
        exportInProgress = false;
    }
}

registerAction('run-exporter', runExport);
