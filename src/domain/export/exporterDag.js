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

export function feedTheDag(exporters) {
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
    progress.setMax(theDag.totalSteps);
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

async function exportCheckpoint(signal) {
    if (!signal) return;
    signal.throwIfAborted();
    await new Promise(resolve => { setTimeout(resolve, 0); });
    signal.throwIfAborted();
}

async function forwardArtifact(exporter, filePath, artifact, children, signal) {
    signal?.throwIfAborted();
    log('export').debug(`Produced artifact "${filePath}"`);
    progress.setOperation(`Producing ${filePath}`);
    progress.increment();
    if (exporter.saveOutputs) await saveArtifact(exporter, filePath, artifact, signal);
    await exportCheckpoint(signal);
    await passArtifactDown(artifact, children, signal);
}

async function forwardTransformedArtifact(exporter, output, children, signal) {
    const { filePath, artifact } = output;
    try {
        await forwardArtifact(exporter, filePath, artifact, children, signal);
    } finally {
        artifact.cleanup?.();
    }
}

async function passArtifactDown(sourceArtifact, targetNodes, signal) {
    for (const node of targetNodes) {
        signal?.throwIfAborted();
        log('export').debug(`Passing to "${node.id}"`);
        const exporter = node.value;
        for await (const output of exporter.transform(sourceArtifact))
            await forwardTransformedArtifact(exporter, output, node.children, signal);
    }
}

/**
 * @param {Array<DagNode>} dagFootNodes
 * @param {AbortSignal} [signal]
 * @returns {Promise<void>}
 */
export async function walkTheDag(dagFootNodes, signal) {
    await exportCheckpoint(signal);
    log('export').debug('Walking the DAG');
    for (const node of dagFootNodes) {
        signal?.throwIfAborted();
        progress.setStatus(`Exporting from ${node.id}`);
        log('export').debug(`Walking from "${node.id}"`);
        const exporter = node.value;
        for await (const { filePath, artifact } of exporter.produce())
            await forwardArtifact(exporter, filePath, artifact, node.children, signal);
    }
}
