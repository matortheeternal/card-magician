import platform from '../../../shared/platformAdapter.js';
import { flushBeforeExit } from '../../../lifecycle.js';
import { registerAction } from '../../../ui/systems/actionSystem.js';
import { openModal } from '../../../ui/modals/modalManager.js';
import * as progress from '../../../ui/systems/progressSystem.js';
import { switchProject } from '../../projects/projectManager.js';
import {
    filterAndSortImageEntries,
    formatImportSummary,
    mapMtgrrRecords,
    parseMtgrrJsonl
} from './mapMtgrrRecords.js';

const L = localize('import-images');
const report = createReporter({ unit: 'ImportImages', label: 'Card Image Importer' });

export const MAGIC_GAME = 'magic';
export const DEFAULT_MTGRR_FOLDER = '~/git/mtgrr';
export const MTGRR_FOLDER_CONFIG_KEY = 'mtgrrFolder';

export function getMtgrrFolder() {
    const configured = activeGame?.config?.get(MTGRR_FOLDER_CONFIG_KEY, '');
    return configured?.trim() || DEFAULT_MTGRR_FOLDER;
}

function finalizeFace(face) {
    if (!face) return;
    activeGame.addComputedProps(face);
    if (face.adventure) activeGame.addComputedProps(face.adventure);
}

function buildCard(cardData) {
    const card = new activeGame.Card(cardData);
    finalizeFace(card.front);
    finalizeFace(card.back);
    return card;
}

async function readAndBuildCards(imagePaths) {
    progress.setStatus(L`Reading card images with MTGRR`);
    progress.setOperation(L`Loading models...`);
    progress.setMax(imagePaths.length);

    let lastDone = 0;
    const unsubscribe = platform.onMtgrrProgress(({ done, total }) => {
        const delta = Math.max(0, done - lastDone);
        lastDone = Math.max(lastDone, done);
        if (delta > 0) progress.increment(delta);
        progress.setOperation(L`Read ${done} of ${total} images`);
    });

    let jsonl;
    try {
        jsonl = await platform.readCardImages(getMtgrrFolder(), imagePaths);
    } finally {
        unsubscribe();
    }

    const records = parseMtgrrJsonl(jsonl);
    const parseManaCost = cost => activeGame.ManaScribe.ManaCost.parse(cost);
    const { cards: cardDataList, summary } = mapMtgrrRecords(records, { parseManaCost });
    const cards = cardDataList.map(buildCard);
    return { cards, summary };
}

async function saveNewProject(project, projectPath) {
    progress.setStatus(L`Saving project`);
    await project.setFilePath(projectPath);
    await project.saveAll(projectPath);
}

async function openInWorkspace(createProject, saveProject) {
    const project = await switchProject(createProject);
    await saveProject(project);
    await activeGame.config.addRecentProject();
}

async function importNewProject(imagePaths, title, projectPath, openProject) {
    let summary;
    await openProject(async () => {
        const project = new activeGame.Project();
        await project.prepareForCards();
        if (title) project.title = title;
        const result = await readAndBuildCards(imagePaths);
        summary = result.summary;
        for (const card of result.cards) project.cards.push(card);
        project.afterCardsChanged();
        return project;
    }, project => saveNewProject(project, projectPath));
    return summary;
}

async function importIntoProject(imagePaths, project) {
    await flushBeforeExit();
    const { cards, summary } = await readAndBuildCards(imagePaths);
    progress.setStatus(L`Saving cards`);
    progress.setRemaining(cards.length);
    try {
        for (const card of cards) {
            await card.save(true);
            project.cards.push(card);
            progress.increment();
        }
    } finally {
        changed(project, 'cards');
        project.afterCardsChanged();
    }
    return summary;
}

async function runImport(folder, performImport) {
    log('state').info('Importing card images from:', folder);
    openModal('cm-progress-modal', {
        title: L`Importing card images...`,
        autoclose: true,
        capturesHotkeys: true
    });
    try {
        const summary = await performImport();
        progress.complete();
        await dialog.alert(formatImportSummary(summary), {
            title: L`Card Image Import Summary`
        });
        return summary;
    } catch (error) {
        progress.onError(error);
        report('import', error, [folder]);
        log('user').error('Error importing card images', error);
    }
}

async function chooseNewProjectLocation(folder, imagePaths, openProject) {
    const { filename } = await platform.getPathParts(folder);
    const title = filename || 'Imported Cards';
    openModal('cm-new-project-modal', {
        title: L`Import Card Images`,
        name: title,
        confirmLabel: L`Import`,
        callback: projectPath => runImport(folder, () => {
            return importNewProject(imagePaths, title, projectPath, openProject);
        })
    });
}

function chooseDestination(project) {
    if (!project) return 'new';
    const message = L`Where should the imported cards go?`;
    return dialog.choose(message, {
        title: L`Import Card Images`,
        choices: [
            { label: L`Add to current project`, value: 'current' },
            { label: L`Create a new project`, value: 'new' }
        ]
    });
}

async function listFolderImages(folder) {
    const entries = await platform.readDirectory(folder);
    const images = filterAndSortImageEntries(entries);
    return Promise.all(
        images.map(item => platform.getJoinedPath(folder, item.entry))
    );
}

export async function chooseCardImageImport(
    openProject = openInWorkspace, project = null
) {
    log('user').info('Import card images');
    const folder = await platform.openFolderDialog(L`Import Card Images`);
    if (!folder) return;
    const imagePaths = await listFolderImages(folder);
    if (!imagePaths.length) {
        const message = L`No supported image files (.png, .jpg, .jpeg, .webp) `
            + L`were found in this folder.`;
        return dialog.alert(message, { title: L`Import Card Images` });
    }
    const destination = await chooseDestination(project);
    if (destination === 'new')
        return chooseNewProjectLocation(folder, imagePaths, openProject);
    if (destination === 'current')
        return runImport(folder, () => importIntoProject(imagePaths, project));
}

registerAction('import-card-images', () => {
    if (activeGame.id !== MAGIC_GAME) {
        return dialog.alert(
            L`Card image import requires a Magic: The Gathering project.`
        );
    }
    return chooseCardImageImport(openInWorkspace, activeProject);
});
