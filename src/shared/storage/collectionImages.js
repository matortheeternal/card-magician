import platform from '../platformAdapter.js';
import ImageFieldValue from '../../domain/card/ImageFieldValue.js';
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
const IMAGE_SUFFIX = ' - ';

export function imageEntries(item) {
    return Object.entries(item).filter(([, value]) => value instanceof ImageFieldValue);
}

export function imageStem(baseName, prop, imageCount) {
    return imageCount > 1 ? `${baseName}${IMAGE_SUFFIX}${prop}` : baseName;
}

export function splitFileName(fileName) {
    const [extension] = fileName.match(EXTENSION_PATTERN) ?? [''];
    return { stem: fileName.slice(0, fileName.length - extension.length), extension };
}

export function isImageFile(fileName) {
    return Object.hasOwn(MIME_TYPES, splitFileName(fileName).extension.toLowerCase());
}

export async function readImage(path) {
    const { extension } = splitFileName(path);
    const bytes = await platform.readBinaryFile(path);
    return createURL(new Blob([bytes], { type: MIME_TYPES[extension.toLowerCase()] }));
}

export async function writeImage(folder, stem, image) {
    const blob = await (await fetch(image.imageUrl)).blob();
    const fileName = `${stem}${EXTENSIONS[blob.type] ?? DEFAULT_EXTENSION}`;
    const path = await platform.getJoinedPath(folder, fileName);
    await platform.writeBinaryFile(path, await blob.arrayBuffer());
    delete image.dirty;
    return fileName;
}
