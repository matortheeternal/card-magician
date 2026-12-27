import platform from '../../shared/platformAdapter.js';
import * as progress from '../../ui/systems/progressSystem.js';

const L = localize('export-manager');

/**
 * @typedef DagNode
 * @template {CardMagicianExporter} T
 * @property {string} id - The id of the exporter this node wraps.
 * @property {T} value - The exporter instance this node wraps.
 * @property {Array<DagNode>} children - The children that consume this node's outputs.
 */

class ExporterDAG {
    constructor() {
        this.nodesById = {};
        this.nodesWithParents = new Set();
    }

    get totalSteps() {
        const countSteps = (nodes, baseCount = 0) => {
            if (!nodes) return 0;
            return nodes.reduce((total, node) => {
                const count = node.value.getOutputCount(baseCount);
                return total + count + countSteps(node.children, count);
            }, 0);
        };

        return countSteps(this.footNodes);
    }

    get nodes() {
        return Object.values(this.nodesById);
    }

    feed(value) {
        return this.nodesById[value.id] ??= { id: value.id, value, children: [] };
    }

    addParent(node, exporter) {
        const parentNode = this.feed(exporter);
        parentNode.children.push(node);
        this.nodesWithParents.add(node);
    }

    dontEatYourTail() {
        const visiting = new Set();
        const visited = new Set();

        function visit(node) {
            if (visiting.has(node))
                throw new Error(`Circular dependency found at exporter ${node.id}`);
            if (visited.has(node)) return;

            visiting.add(node);
            for (const child of node.children) visit(child);
            visiting.delete(node);
            visited.add(node);
        }

        for (const node of this.nodes)
            visit(node);
    }

    get footNodes() {
        return this.nodes.filter(node => !this.nodesWithParents.has(node));
    }
}

/**
 * @param {Array<CardMagicianExporter>} exporters
 * @param {object} [options]
 * @param {boolean} [options.reportMax] - Whether to set the progress maximum to
 * the number of outputs. A caller that splits one export into parts sets it
 * itself.
 * @returns {Array<DagNode>}
 */
export function feedTheDag(exporters, { reportMax = true } = {}) {
    log('export').debug('Feeding the DAG');
    const exportersById = exporters.toDictionary(exporter => exporter.id);
    const theDag = new ExporterDAG();
    exporters.forEach(exporter => {
        const node = theDag.feed(exporter);
        Object.keys(exporter.dependencies).forEach(id => {
            const exporter = exportersById[id];
            if (!exporter) throw new Error(`Exporter ${id} not found.`);
            theDag.addParent(node, exporter);
        });
    });
    theDag.dontEatYourTail();
    if (reportMax) progress.setMax(theDag.totalSteps);
    return theDag.footNodes;
}

const outputHandlers = [{
    match: output => typeof output === 'string',
    write: async (filePath, output) => platform.writeFile(filePath, output)
}, {
    match: output => output.constructor === Uint8Array,
    write: async (filePath, output) => platform.writeBinaryFile(filePath, output)
}];

function getHandler(output, exporter) {
    const handler = outputHandlers.find(h => h.match(output));
    if (handler) return handler;
    throw new Error(
        `Exporter ${exporter.id} returned unexpected type:\n`
        + `  ${typeof output}, constructor ${output?.constructor?.name}`
    );
}

function trackExport(artifact, filePath, hash) {
    if (!hash || ! artifact.card) return;
    activeProject.trackExport(artifact.card, artifact.faceKey, filePath, hash);
}

async function exportUnchanged(artifact, artifactPath, filePath, hash) {
    if (!artifact.card || !hash) return false;
    const previous = activeProject.getImageExport(artifact.card, artifact.faceKey);
    if (previous?.hash !== hash || previous.filePath !== artifactPath) return false;
    return platform.checkFileExists(filePath);
}

async function saveArtifact(exporter, localPath, artifact, context) {
    const { signal, reporter } = context;
    const hash = await artifact.hash();
    const artifactPath = await platform.getJoinedPath(exporter.folder, localPath);
    const filePath = await platform.getJoinedPath(
        activeProject.folderPath, 'dist', artifactPath
    );
    if (await exportUnchanged(artifact, artifactPath, filePath, hash)) {
        log('export').info(`Skipped unchanged ${artifactPath}`);
        reporter.saved(localPath, true);
        return;
    }
    signal?.throwIfAborted();
    const output = await artifact.toBuffer();
    if (!output) return;
    const handler = getHandler(output, exporter);
    log('export').info(`Saving ${artifactPath}`);
    signal?.throwIfAborted();
    await handler.write(filePath, output);
    trackExport(artifact, artifactPath, hash);
    reporter.saved(localPath, false);
}

const BACKGROUND_SAVES = 3;

// Saves artifacts that allow it (savesInBackground) while the export renders
// the next outputs, with at most BACKGROUND_SAVES running at once. A failed
// save fails the export at the next output.
class SaveQueue {
    running = new Set();
    error = null;

    async add(save) {
        this.throwIfFailed();
        const task = save()
            .catch(error => { this.error ??= error; })
            .finally(() => this.running.delete(task));
        this.running.add(task);
        while (this.running.size >= BACKGROUND_SAVES)
            await Promise.race(this.running);
        this.throwIfFailed();
        // Wrapped, so that awaiting add() doesn't wait for the save itself.
        return { done: task };
    }

    throwIfFailed() {
        if (this.error) throw this.error;
    }

    async settle() {
        await Promise.all(this.running);
    }
}

async function exportCheckpoint(signal) {
    if (!signal) return;
    signal.throwIfAborted();
    await new Promise(resolve => { setTimeout(resolve, 0); });
    signal.throwIfAborted();
}

// Returns { done } for an artifact saved in the background.
async function startSave(exporter, filePath, artifact, context) {
    const { saves } = context;
    if (!exporter.saveOutputs) return;
    const save = () => saveArtifact(exporter, filePath, artifact, context);
    if (artifact.savesInBackground) return saves.add(save);
    await save();
}

async function forwardArtifact(exporter, filePath, artifact, children, context) {
    const { signal } = context;
    signal?.throwIfAborted();
    log('export').debug(`Produced artifact "${filePath}"`);
    context.reporter.output(exporter);
    const backgroundSave = await startSave(exporter, filePath, artifact, context);
    await exportCheckpoint(signal);
    await passArtifactDown(artifact, children, context);
    return backgroundSave;
}

async function forwardTransformedArtifact(exporter, output, children, context) {
    const { filePath, artifact } = output;
    let backgroundSave;
    try {
        backgroundSave = await forwardArtifact(
            exporter, filePath, artifact, children, context
        );
    } finally {
        const cleanup = () => artifact.cleanup?.();
        if (backgroundSave) backgroundSave.done.finally(cleanup);
        if (!backgroundSave) cleanup();
    }
}

async function passArtifactDown(sourceArtifact, targetNodes, context) {
    for (const node of targetNodes) {
        context.signal?.throwIfAborted();
        log('export').debug(`Passing to "${node.id}"`);
        const exporter = node.value;
        for await (const output of exporter.transform(sourceArtifact))
            await forwardTransformedArtifact(exporter, output, node.children, context);
    }
}

// The exporters that save what this node's outputs become, by their labels:
// internal ones, such as card sheets, mean nothing to users.
function savedLabels(node, labels = new Set()) {
    const { metadata, saveOutputs } = node.value;
    if (saveOutputs && !metadata.internal) labels.add(metadata.label ?? metadata.id);
    for (const child of node.children) savedLabels(child, labels);
    return labels;
}

/**
 * Describes an export for its progress: "Exporting Card Images", or "Exporting
 * Card Images in 4 windows" when it is split between windows.
 *
 * @param {Array<string>} labels - Labels of the exporters that save outputs.
 * @param {number} [windows]
 * @returns {string}
 */
export function exportingMessage(labels, windows = 1) {
    const names = labels.join(', ');
    if (windows > 1) return L`Exporting ${names} in ${windows} windows`;
    return L`Exporting ${names}`;
}

/**
 * @param {string} fileName
 * @param {boolean} unchanged - Whether the file was left as it was.
 * @returns {string}
 */
export function savedMessage(fileName, unchanged) {
    if (unchanged) return L`${fileName} is unchanged`;
    return L`Saved ${fileName}`;
}

/**
 * @typedef ExportReporter
 * @property {function(string): void} status - Describes the exporters run next.
 * @property {function(CardMagicianExporter): void} output - Called for each
 * output, with the exporter that produced it.
 * @property {function(string, boolean): void} saved - Called with an output's
 * file name once it has been saved, or skipped because it is unchanged.
 */

/** @type {ExportReporter} */
export const progressReporter = {
    status: message => progress.setStatus(message),
    output: () => progress.increment(),
    saved: (fileName, unchanged) => {
        progress.setOperation(savedMessage(fileName, unchanged));
    }
};

/**
 * Reports one part of an export that is split between windows. It counts only
 * the outputs that are saved, as the whole export's progress does, and leaves
 * the status to whatever runs the whole export.
 *
 * @param {object} callbacks
 * @param {function(number): void} callbacks.count - Counts saved outputs.
 * @param {function(string, boolean): void} callbacks.saved
 * @returns {ExportReporter}
 */
export function partReporter({ count, saved }) {
    return {
        status: () => {},
        output: exporter => {
            if (exporter.saveOutputs) count(1);
        },
        saved
    };
}

async function walkFrom(node, context) {
    context.signal?.throwIfAborted();
    const labels = [...savedLabels(node)];
    if (labels.length > 0) context.reporter.status(exportingMessage(labels));
    log('export').debug(`Walking from "${node.id}"`);
    const exporter = node.value;
    for await (const { filePath, artifact } of exporter.produce())
        await forwardArtifact(exporter, filePath, artifact, node.children, context);
}

/**
 * @param {Array<DagNode>} dagFootNodes
 * @param {AbortSignal} [signal]
 * @param {object} [options]
 * @param {ExportReporter} [options.reporter] - Reports the export's progress;
 * shows it in the progress modal by default.
 * @returns {Promise<void>}
 */
export async function walkTheDag(dagFootNodes, signal, options = {}) {
    const { reporter = progressReporter } = options;
    await exportCheckpoint(signal);
    log('export').debug('Walking the DAG');
    const context = { signal, reporter, saves: new SaveQueue() };
    try {
        for (const node of dagFootNodes) await walkFrom(node, context);
    } finally {
        // No save may still be writing once the export has ended, even if it failed.
        await context.saves.settle();
    }
    context.saves.throwIfFailed();
}
