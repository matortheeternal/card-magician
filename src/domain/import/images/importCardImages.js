import platform from '../../../shared/platformAdapter.js';
import { flushBeforeExit } from '../../../lifecycle.js';
import { registerAction } from '../../../ui/systems/actionSystem.js';
import { openModal } from '../../../ui/modals/modalManager.js';
import * as progress from '../../../ui/systems/progressSystem.js';
import { switchProject } from '../../projects/projectManager.js';
import { getGames } from '../../game/gameManager.js';
import { listFolderImages } from './cardImageFiles.js';
import { readCardImages } from './readCardImages.js';

const L = localize('import-images');
const report = createReporter({ unit: 'ImportImages', label: 'Card Image Importer' });

function activeImporter() {
    const importer = activeGame?.cardImageImporter;
    if (!importer)
        throw new Error(L`This game does not support importing card images.`);
    return importer;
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
        project.title = title;
        result = await readCardImages(activeImporter(), imagePaths);
        project.cards.push(...result.cards);
        project.afterCardsChanged();
        return project;
    }, project => saveNewProject(project, projectPath));
    return result;
}

async function saveCards(project, cards) {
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
}

async function importIntoProject(imagePaths, project) {
    await flushBeforeExit();
    const result = await readCardImages(activeImporter(), imagePaths);
    await saveCards(project, result.cards);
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
        const title = L`Card Image Import Summary`;
        await dialog.alert(result.formatSummary(), { title });
        return result.summary;
    } catch (error) {
        progress.onError(error);
        report('import', error, [folder]);
        log('user').error('Error importing card images', error);
    }
}

async function chooseNewProjectLocation(folder, imagePaths, openProject) {
    const { filename } = await platform.getPathParts(folder);
    const title = filename || L`Imported Cards`;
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
    return dialog.choose(L`Where should the imported cards go?`, {
        title: L`Import Card Images`,
        choices: [
            { label: L`Add to current project`, value: 'current' },
            { label: L`Create a new project`, value: 'new' }
        ]
    });
}

function alertNoImages() {
    const message = L`No supported image files (.png, .jpg, .jpeg, .webp) `
        + L`were found in this folder.`;
    return dialog.alert(message, { title: L`Import Card Images` });
}

export function getCardImageImportGames() {
    if (!platform.canRunCardReader) return [];
    return getGames().filter(game => game.cardImageImport === true);
}

export async function chooseCardImageImport(
    openProject = openInWorkspace, project = null
) {
    log('user').info('Import card images');
    const folder = await platform.openFolderDialog(L`Import Card Images`);
    if (!folder) return;
    const imagePaths = await listFolderImages(folder);
    if (!imagePaths.length) return alertNoImages();
    const destination = await chooseDestination(project);
    if (destination === 'new')
        return chooseNewProjectLocation(folder, imagePaths, openProject);
    if (destination === 'current')
        return runImport(folder, () => importIntoProject(imagePaths, project));
}

registerAction('import-card-images', () => {
    if (!platform.canRunCardReader || !activeGame?.cardImageImporter)
        return dialog.alert(L`Card image import is not available for this game.`);
    return chooseCardImageImport(openInWorkspace, activeProject);
});
