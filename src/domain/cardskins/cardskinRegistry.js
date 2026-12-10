import { getExtensionDirectory } from '../../shared/extensionManager.js';
import Cardskin from './Cardskin.js';

const MANIFEST_SUFFIX = '/cardskin.json';
const cardskins = new Map();

function isFile(entry) {
    return entry.type === 'FILE';
}

function cardskinFolders(files) {
    const folders = [];
    for (const file of files) {
        if (!file.endsWith(MANIFEST_SUFFIX)) continue;
        folders.push(file.slice(0, -MANIFEST_SUFFIX.length));
    }
    return folders;
}

function filesIn(files, folder) {
    const prefix = `${folder}/`;
    const paths = new Set();
    for (const file of files) {
        if (!file.startsWith(prefix)) continue;
        paths.add(file.slice(prefix.length));
    }
    return paths;
}

async function loadColorPie(directory, colorKey, entry) {
    const { pie } = entry;
    if (!pie) return null;
    if (typeof pie !== 'string') return pie;
    try {
        return await directory.readJson(pie);
    } catch (error) {
        log('plugin').warn('Skipped unreadable cardskin pie', colorKey, pie, error);
        return null;
    }
}

async function loadPies(directory, colors = {}) {
    const pies = {};
    for (const [colorKey, entry] of Object.entries(colors)) {
        const pie = await loadColorPie(directory, colorKey, entry);
        if (pie) pies[colorKey] = pie;
    }
    return pies;
}

async function loadCardskin(root, files, folder) {
    try {
        const directory = root.child(folder);
        const metadata = await directory.readJson('cardskin.json');
        const pies = await loadPies(directory, metadata.colors);
        const cardskin = new Cardskin(directory, metadata, filesIn(files, folder), pies);
        cardskins.set(cardskin.id, cardskin);
    } catch (error) {
        log('plugin').warn('Skipped an unreadable cardskin', folder, error);
    }
}

export async function loadCardskins() {
    cardskins.clear();
    const root = getExtensionDirectory().child('cardskins');
    if (!await root.existsDirectory()) return;
    const entries = await root.readDirectory({ recursive: true });
    const files = entries.filter(isFile).map(entry => entry.entry);
    const folders = cardskinFolders(files);
    await Promise.all(folders.map(folder => loadCardskin(root, files, folder)));
}

export function getCardskin(id) {
    return cardskins.get(id);
}

export function getCardskins() {
    return [...cardskins.values()];
}
