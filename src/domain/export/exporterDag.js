import platform from '../../shared/platformAdapter.js';
import * as progress from '../../ui/systems/progressSystem.js';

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
    progress.setOperation('Checking for circular dependencies');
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

function exportUnchanged(artifact, filePath, hash) {
    if (!artifact.card || !hash) return;
    const cardExportInfo = activeProject.getImageExport(
        artifact.card,
        artifact.faceKey
    );
    return cardExportInfo?.hash === hash;
}

async function saveArtifact(exporter, localPath, artifact, signal) {
    const hash = await artifact.hash();
    const artifactPath = await platform.getJoinedPath(exporter.folder, localPath);
    if (exportUnchanged(artifact, artifactPath, hash)) {
        log('export').info(`Skipped unchanged ${artifactPath}`);
        return;
    }
    signal?.throwIfAborted();
    const output = await artifact.toBuffer();
    if (!output) return;
    const handler = getHandler(output, exporter);
    log('export').info(`Saving ${artifactPath}`);
    const filePath = await platform.getJoinedPath(
        activeProject.folderPath, 'dist', artifactPath
    );
    signal?.throwIfAborted();
    await handler.write(filePath, output);
    trackExport(artifact, artifactPath, hash);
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
    const { signal, saves } = context;
    if (!exporter.saveOutputs) return;
    const save = () => saveArtifact(exporter, filePath, artifact, signal);
    if (artifact.savesInBackground) return saves.add(save);
    await save();
}

async function forwardArtifact(exporter, filePath, artifact, children, context) {
    const { signal } = context;
    signal?.throwIfAborted();
    log('export').debug(`Produced artifact "${filePath}"`);
    progress.setOperation(`Producing ${filePath}`);
    context.onOutput(exporter);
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

async function walkFrom(node, context) {
    context.signal?.throwIfAborted();
    progress.setStatus(`Exporting from ${node.id}`);
    log('export').debug(`Walking from "${node.id}"`);
    const exporter = node.value;
    for await (const { filePath, artifact } of exporter.produce())
        await forwardArtifact(exporter, filePath, artifact, node.children, context);
}

function countOutput() {
    progress.increment();
}

/**
 * @param {Array<DagNode>} dagFootNodes
 * @param {AbortSignal} [signal]
 * @param {object} [options]
 * @param {function(CardMagicianExporter): void} [options.onOutput] - Called for
 * each output, with the exporter that produced it. Counts it towards the
 * export's progress by default.
 * @returns {Promise<void>}
 */
export async function walkTheDag(dagFootNodes, signal, { onOutput = countOutput } = {}) {
    await exportCheckpoint(signal);
    log('export').debug('Walking the DAG');
    const context = { signal, onOutput, saves: new SaveQueue() };
    try {
        for (const node of dagFootNodes) await walkFrom(node, context);
    } finally {
        // No save may still be writing once the export has ended, even if it failed.
        await context.saves.settle();
    }
    context.saves.throwIfFailed();
}
