import platform from '../../shared/platformAdapter.js';
import sanitize from 'sanitize-filename';
import { setActiveEditorCard } from '../projects/projectManager.js';

const L = localize('automate-modal');
const SCRIPT_EXTENSION = /\.js$/i;
const loadedScripts = new Map();

function userScriptsFolder() {
    return platform.getJoinedPath(appEnvironment.paths.data, 'scripts');
}

async function loadScriptFolder(folder) {
    if (!await platform.checkFolderExists(folder)) return;
    const entries = await platform.readDirectory(folder);
    for (const { entry, type, path } of entries) {
        if (type !== 'FILE' || !SCRIPT_EXTENSION.test(entry)) continue;
        const source = await platform.readFile(path, 'utf8');
        loadedScripts.set(entry, { folder, source });
    }
}

export async function loadScripts() {
    await loadScriptFolder('scripts');
    await loadScriptFolder(await userScriptsFolder());
}

export function getScripts() {
    return [...loadedScripts].map(([filename, { source }]) => ({
        id: filename, name: filename.replace(SCRIPT_EXTENSION, ''), source
    }));
}

function scriptFilename(name) {
    const normalized = name.trim().replace(SCRIPT_EXTENSION, '').normalize('NFC');
    const stem = sanitize(normalized, { replacement: '-' });
    if (!stem) throw new Error(L`Enter a valid script name.`);
    return stem + '.js';
}

function availableFilename(name, id) {
    const filename = scriptFilename(name);
    const duplicate = [...loadedScripts.keys()].find(key =>
        key.toLowerCase() === filename.toLowerCase());
    if (duplicate && duplicate !== id)
        throw new Error(L`A script with that name already exists.`);
    return duplicate ?? filename;
}

export async function saveScript({ id, name, source }) {
    const destination = availableFilename(name, id);
    const folder = await userScriptsFolder();
    const path = await platform.getJoinedPath(folder, destination);
    if (!id && await platform.checkFileExists(path))
        throw new Error(L`A script with that name already exists.`);
    await platform.createDirectory(folder);
    await platform.writeFile(path, source);
    loadedScripts.set(destination, { folder, source });
    return destination;
}

export async function renameScript(id, name) {
    const destination = availableFilename(name, id);
    if (destination === id) return id;
    const script = loadedScripts.get(id);
    const from = await platform.getJoinedPath(script.folder, id);
    const to = await platform.getJoinedPath(script.folder, destination);
    if (await platform.checkFileExists(to))
        throw new Error(L`A script with that name already exists.`);
    await platform.moveFile(from, to);
    loadedScripts.delete(id);
    loadedScripts.set(destination, script);
    return destination;
}

async function saveChangedCards(project, before, counts) {
    for (const card of project.cards) {
        if (window.activeProject !== project)
            throw new Error(L`The active project changed during the script.`);
        if (before.get(card) === JSON.stringify(card)) continue;
        await card.save();
        if (before.has(card)) counts.updated++;
        if (!before.has(card)) counts.created++;
    }
}

async function applyScript(script, project, cards, game, logger, counts) {
    const scriptFunction = new Function(
        'card', 'logger', 'addCard', 'game', script.source
    );
    const addCard = () => {
        const card = new game.Card();
        project.cards.push(card);
        return card;
    };
    const before = new Map(project.cards.map(card => [card, JSON.stringify(card)]));
    try {
        for (const card of cards) {
            logger.info(`Applying ${script.name} to ${card.name}`);
            await scriptFunction(card, logger, addCard, game);
        }
    } finally {
        await saveChangedCards(project, before, counts);
    }
}

export async function runScript(script, project, cards, game) {
    const logger = log('script');
    const counts = { updated: 0, created: 0 };
    try {
        await applyScript(script, project, cards, game, logger, counts);
        return counts;
    } catch (error) {
        logger.error('Failed to run script', error);
        return { ...counts, error };
    } finally {
        changed(project, 'cards');
        if (window.activeProject === project && window.selectedProjectCard)
            await setActiveEditorCard(window.selectedProjectCard);
    }
}
