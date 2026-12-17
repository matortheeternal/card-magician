import platform from '../../../shared/platformAdapter.js';
import { flushBeforeExit } from '../../../lifecycle.js';
import { registerAction } from '../../../ui/systems/actionSystem.js';
import { openModal } from '../../../ui/modals/modalManager.js';
import * as progress from '../../../ui/systems/progressSystem.js';
import { switchProject } from '../../projects/projectManager.js';
import { getGames } from '../../game/gameManager.js';

const L = localize('import-images');
const report = createReporter({ unit: 'ImportImages', label: 'Card Image Importer' });
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

function isSupportedImageFile(name) {
    const dot = name.lastIndexOf('.');
    if (dot < 0) return false;
    return IMAGE_EXTENSIONS.has(name.slice(dot).toLowerCase());
}

export function filterAndSortImageEntries(entries) {
    const entryName = item => item?.entry ?? item?.name ?? '';
    return entries
        .filter(item => {
            const name = entryName(item);
            if (!name) return false;
            if (item.type && item.type !== 'FILE') return false;
            if (item.isDirectory === true || item.isFile === false) return false;
            return isSupportedImageFile(name);
        })
        .sort((a, b) => entryName(a).localeCompare(entryName(b)));
}

function createIpcEngine(sessionId) {
    return {
        detectCard: imagePath => platform.cardReaderDetect(sessionId, imagePath),
        readCardLines: (imagePath, scale, foundLines, maskKey) => {
            return platform.cardReaderReadLines(
                sessionId, imagePath, scale, foundLines, maskKey
            );
        }
    };
}

async function readAndBuildCards(imagePaths) {
    const importer = activeGame?.cardImageImporter;
    if (!importer)
        throw new Error(L`This game does not support importing card images.`);

    progress.setStatus(L`Loading card reader models`);
    progress.setOperation(L`Initializing ONNX models...`);
    progress.setMax(imagePaths.length);

    const sessionId = await platform.cardReaderOpen(importer.getModelFolder());
    const engine = createIpcEngine(sessionId);
    const records = [];
    try {
        progress.setStatus(L`Reading card images`);
        for (let i = 0; i < imagePaths.length; i++) {
            progress.setOperation(L`Reading ${i + 1} of ${imagePaths.length} images`);
            records.push(await importer.readCard(engine, imagePaths[i]));
            progress.increment();
        }
    } finally {
        await platform.cardReaderClose(sessionId);
    }

    const { cards: cardDataList, summary } = importer.mapRecords(records);
    const cards = cardDataList.map(cardData => importer.buildCard(cardData));
    return { cards, summary, formatSummary: () => importer.formatSummary(summary) };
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
    let result;
    await openProject(async () => {
        const project = new activeGame.Project();
        await project.prepareForCards();
        if (title) project.title = title;
        result = await readAndBuildCards(imagePaths);
        for (const card of result.cards) project.cards.push(card);
        project.afterCardsChanged();
        return project;
    }, project => saveNewProject(project, projectPath));
    return result;
}

async function importIntoProject(imagePaths, project) {
    await flushBeforeExit();
    const result = await readAndBuildCards(imagePaths);
    progress.setStatus(L`Saving cards`);
    progress.setRemaining(result.cards.length);
    try {
        for (const card of result.cards) {
            await card.save(true);
            project.cards.push(card);
            progress.increment();
        }
    } finally {
        changed(project, 'cards');
        project.afterCardsChanged();
    }
    return result;
}

async function runImport(folder, performImport) {
    log('state').info('Importing card images from:', folder);
    openModal('cm-progress-modal', {
        title: L`Importing card images...`,
        autoclose: true,
        capturesHotkeys: true
    });
    try {
        const result = await performImport();
        progress.complete();
        await dialog.alert(result.formatSummary(), {
            title: L`Card Image Import Summary`
        });
        return result.summary;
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

export function getCardImageImportGames() {
    if (!platform.canRunCardReader) return [];
    return getGames().filter(game => Boolean(game.supportsCardImageImport));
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
    if (!platform.canRunCardReader || !activeGame?.cardImageImporter) {
        return dialog.alert(
            L`Card image import is not available for this game.`
        );
    }
    return chooseCardImageImport(openInWorkspace, activeProject);
});
