import ImageFieldValue from './ImageFieldValue.js';
import {
    applyCardDefaultSnapshot, snapshotCardDefaults
} from './cardDefaultSnapshot.js';
import YAMLSerializer from '../projects/serializers/YAMLSerializer.js';
import platform from '../../shared/platformAdapter.js';
import { readFileEntries, loadImageFile } from '../../shared/fsUtils.js';
import { createURL } from '../../ui/systems/objectUrlSystem.js';

const UUID_FILENAME_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const YAML_EXTENSION_PATTERN = /\.yml$/i;

export const CARD_CLIPBOARD_TYPE = 'web application/x-card-magician-cards';

const SNAPSHOT_VERSION = 1;
const DEFAULTS_FILENAME = 'defaults.json';
let previousSnapshotPath;

async function saveSnapshotImages(card, snapshotPath) {
    for (const [key, image] of card.files.fields) {
        if (!(image instanceof ImageFieldValue) || !image.imageUrl) continue;
        const data = await image.loadImageData();
        const definition = card.files.resolveDefinition(key);
        const extension = definition.extensionForData?.(data);
        const imagePath = await platform.getJoinedPath(
            snapshotPath, definition.getFilename(card, extension)
        );
        await platform.writeBinaryFile(imagePath, data);
    }
}

async function restoreSnapshotImages(card) {
    for (const [key, image] of card.files.fields) {
        const imagePath = card.files.get(key);
        if (!(image instanceof ImageFieldValue) || !imagePath) continue;
        image.imageUrl = createURL(await loadImageFile(imagePath));
        image.dirty = true;
    }
}

function clipboardRootPath() {
    return platform.getJoinedPath(appEnvironment.paths.data, 'card-clipboard');
}

async function saveDefaultsSnapshot(defaults, snapshotPath) {
    if (!Object.keys(defaults).length) return;
    const filePath = await platform.getJoinedPath(snapshotPath, DEFAULTS_FILENAME);
    await platform.writeFile(filePath, JSON.stringify(defaults));
}

async function loadDefaultsSnapshot(snapshotPath) {
    const filePath = await platform.getJoinedPath(snapshotPath, DEFAULTS_FILENAME);
    if (!await platform.checkFileExists(filePath)) return null;
    return JSON.parse(await platform.readFile(filePath));
}

function isSameProject(payload, project) {
    if (payload.sourceProjectId && payload.sourceProjectId === project.id) return true;
    if (payload.sourceProjectPath && payload.sourceProjectPath === project.filePath)
        return true;
    return false;
}

async function saveCardSnapshot(card, snapshotPath, cardFiles, defaults) {
    const filename = `${card.baseName}.yml`;
    const filePath = await platform.getJoinedPath(snapshotPath, filename);
    await YAMLSerializer.save(filePath, card);
    cardFiles.push(filename);

    const cardDefaults = snapshotCardDefaults(card, activeProject);
    if (Object.keys(cardDefaults).length) defaults[filename] = cardDefaults;

    await saveSnapshotImages(card, snapshotPath);
}

async function createSnapshot(cards) {
    const rootPath = await clipboardRootPath();
    const snapshotPath = await platform.getJoinedPath(rootPath, crypto.randomUUID());
    await platform.createDirectory(rootPath);
    await platform.createDirectory(snapshotPath);

    try {
        const cardFiles = [];
        const defaults = {};
        for (const card of cards)
            await saveCardSnapshot(card, snapshotPath, cardFiles, defaults);
        await saveDefaultsSnapshot(defaults, snapshotPath);

        return {
            snapshotPath,
            payload: {
                version: SNAPSHOT_VERSION,
                game: activeProject.game,
                sourceProjectId: activeProject.id,
                sourceProjectPath: activeProject.filePath || undefined,
                snapshotPath,
                cardFiles,
            }
        };
    } catch (error) {
        await cleanupSnapshot(snapshotPath);
        throw error;
    }
}

async function cleanupSnapshot(snapshotPath) {
    if (!snapshotPath) return;
    try {
        await platform.rmrf(snapshotPath);
    } catch (error) {
        log('fs').warn('Failed to remove card clipboard snapshot', error);
    }
}

export async function writeCardsToClipboard(cards, imageBlob, ready) {
    const snapshotPromise = Promise.resolve(ready).then(() => {
        return createSnapshot(cards);
    });

    try {
        const cardData = snapshotPromise.then(({ payload }) => new Blob(
            [JSON.stringify(payload)],
            { type: CARD_CLIPBOARD_TYPE }
        ));
        const item = new ClipboardItem({
            [CARD_CLIPBOARD_TYPE]: cardData,
            'image/png': imageBlob,
        });
        await navigator.clipboard.write([item]);
        const { snapshotPath } = await snapshotPromise;
        await cleanupSnapshot(previousSnapshotPath);
        previousSnapshotPath = snapshotPath;
    } catch (error) {
        const snapshot = await snapshotPromise.catch(() => null);
        await cleanupSnapshot(snapshot?.snapshotPath);
        throw error;
    }
}

async function getClipboardPayload() {
    const items = await navigator.clipboard.read();
    const item = items.find(item => item.types.includes(CARD_CLIPBOARD_TYPE));
    if (!item) return null;
    const blob = await item.getType(CARD_CLIPBOARD_TYPE);
    return JSON.parse(await blob.text());
}

function isCardFilename(filename) {
    return typeof filename === 'string'
        && !filename.includes('/')
        && !filename.includes('\\')
        && YAML_EXTENSION_PATTERN.test(filename);
}

function hasValidPayloadShape(payload) {
    if (payload?.version !== SNAPSHOT_VERSION) return false;
    if (payload.game !== activeProject.game) return false;
    if (!payload.snapshotPath || !Array.isArray(payload.cardFiles)) return false;
    return payload.cardFiles.length > 0 && payload.cardFiles.every(isCardFilename);
}

async function validatePayload(payload) {
    if (!hasValidPayloadShape(payload)) return false;
    const rootPath = await clipboardRootPath();
    const { filename, parentPath } = await platform.getPathParts(payload.snapshotPath);
    return parentPath === rootPath && UUID_FILENAME_PATTERN.test(filename);
}

export async function readCardsFromClipboard() {
    const payload = await getClipboardPayload();
    if (!await validatePayload(payload)) return [];

    const files = await readFileEntries(payload.snapshotPath);
    const filesByName = new Map(files.map(({ entry, path }) => {
        return [entry.toLowerCase(), path];
    }));

    const defaults = isSameProject(payload, activeProject)
        ? null
        : await loadDefaultsSnapshot(payload.snapshotPath);

    const cards = [];
    for (const filename of payload.cardFiles) {
        const filePath = filesByName.get(filename.toLowerCase());
        if (!filePath) continue;
        const card = await activeProject.loadCard(filePath);
        applyCardDefaultSnapshot(card, defaults?.[filename]);
        await card.loadFiles(filesByName);

        await restoreSnapshotImages(card);
        card.files.detach();
        cards.push(card);
    }
    return cards;
}

async function snapshotFolderName(snapshotPath) {
    if (!snapshotPath) return null;
    return (await platform.getPathParts(snapshotPath)).filename;
}

async function snapshotsInUse() {
    const payload = await getClipboardPayload();
    const paths = [previousSnapshotPath, payload?.snapshotPath];
    return new Set(await Promise.all(paths.map(snapshotFolderName)));
}

export async function clearUnusedSnapshots() {
    const rootPath = await clipboardRootPath();
    if (!await platform.checkFolderExists(rootPath)) return;
    const inUse = await snapshotsInUse();
    for (const { entry, path } of await platform.readDirectory(rootPath)) {
        if (inUse.has(entry)) continue;
        await platform.rmrf(path);
    }
}
