import platform from '../../../shared/platformAdapter.js';
import { installProject, switchProject } from '../../projects/projectManager.js';
import { runExporters } from '../exporterManager.js';
import { partReporter } from '../exporterDag.js';

// The export the loaded project was read for. The main window saves its changes
// before each export, so each export reads the project again.
let loadedExportId = null;

async function loadProject(job, prepareGameSession) {
    if (loadedExportId === job.exportId) return;
    loadedExportId = null;
    await prepareGameSession(job.gameId);
    await switchProject(() => activeGame.Project.load(job.filePath), installProject);
    loadedExportId = job.exportId;
}

function findCards(baseNames) {
    const cardsByName = new Map(activeProject.cards.map(card => [card.baseName, card]));
    return baseNames.map(baseName => {
        const card = cardsByName.get(baseName);
        if (!card) throw new Error(`Card ${baseName} is not in the saved project`);
        return card;
    });
}

function exportInfoFor(baseNames) {
    const entries = baseNames.map(name => [name, activeProject.exportInfo[name]]);
    return Object.fromEntries(entries.filter(([, info]) => info));
}

/**
 * Exports some of the project's cards, for the main window.
 *
 * @param {RenderJob} job
 * @param {function(object): void} report - Sends progress to the main window:
 * { count } for saved outputs, { saved, unchanged } once each is saved.
 * @param {function(string): Promise<void>} prepareGameSession
 * @returns {Promise<{exportInfo: object}>} The export info of the job's cards.
 */
async function runJob(job, report, prepareGameSession) {
    await loadProject(job, prepareGameSession);
    const cards = findCards(job.cards);
    activeProject.exportInfo = structuredClone(job.exportInfo);
    await runExporters(job.params, null, {
        cards,
        sharedOutputs: job.sharedOutputs,
        reporter: partReporter({
            count: count => report({ count }),
            saved: (saved, unchanged) => report({ saved, unchanged })
        })
    });
    return { exportInfo: exportInfoFor(job.cards) };
}

/**
 * Runs this window as a render worker: a hidden window that exports the cards
 * the main window gives it.
 *
 * @param {function(string): Promise<void>} prepareGameSession - Loads a game's
 * templates, exporters and other resources.
 * @returns {Promise<void>}
 */
export function serveRenderJobs(prepareGameSession) {
    return platform.serveRenderJobs((job, report) => {
        return runJob(job, report, prepareGameSession);
    });
}
