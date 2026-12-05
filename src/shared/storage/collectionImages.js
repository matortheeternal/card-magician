import platform from '../platformAdapter.js';
import ImageFieldValue from '../../domain/card/ImageFieldValue.js';
import { readFileEntries } from '../fsUtils.js';
import { createURL } from '../../ui/systems/objectUrlSystem.js';

const DEFAULT_EXTENSION = '.png';
const EXTENSIONS = {
    'image/png': '.png',
    'image/svg+xml': '.svg',
    'image/jpeg': '.jpg',
    'image/webp': '.webp',
    'image/gif': '.gif'
};
const MIME_TYPES = Object.fromEntries(
    Object.entries(EXTENSIONS).map(([type, extension]) => [extension, type])
);
const EXTENSION_PATTERN = /\.[^.]+$/;

function imageEntries(item) {
    return Object.entries(item).filter(([, value]) => value instanceof ImageFieldValue);
}

function mimeType(file) {
    const [extension] = file.match(EXTENSION_PATTERN) ?? [DEFAULT_EXTENSION];
    return MIME_TYPES[extension.toLowerCase()] ?? MIME_TYPES[DEFAULT_EXTENSION];
}

async function writeImage(folder, item, prop, image, force) {
    if (!image.imageUrl) return null;
    if (image.file && !image.dirty && !force) return image.file;
    const blob = await (await fetch(image.imageUrl)).blob();
    const file = `${item.id}-${prop}${EXTENSIONS[blob.type] ?? DEFAULT_EXTENSION}`;
    await platform.writeBinaryFile(
        await platform.getJoinedPath(folder, file), await blob.arrayBuffer()
    );
    image.file = file;
    delete image.dirty;
    return file;
}

export async function writeCollectionImages(folder, items, force = false) {
    const files = new Set();
    for (const item of items) {
        for (const [prop, image] of imageEntries(item))
            files.add(await writeImage(folder, item, prop, image, force));
    }
    files.delete(null);
    return files;
}

async function loadImage(folder, image) {
    const path = await platform.getJoinedPath(folder, image.file);
    if (!await platform.checkFileExists(path)) return;
    const bytes = await platform.readBinaryFile(path);
    image.imageUrl = createURL(new Blob([bytes], { type: mimeType(image.file) }));
}

function storedImages(items) {
    return items.flatMap(imageEntries)
        .map(([, image]) => image)
        .filter(image => image.file);
}

export async function loadCollectionImages(folder, items) {
    for (const image of storedImages(items)) await loadImage(folder, image);
}

export async function removeUnusedImages(folder, usedFiles) {
    for (const { entry, path } of await readFileEntries(folder))
        if (!usedFiles.has(entry)) await platform.rmrf(path);
}
