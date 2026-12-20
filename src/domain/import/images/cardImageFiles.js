import platform from '../../../shared/platformAdapter.js';

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

function entryName(item) {
    return item?.entry ?? item?.name ?? '';
}

function isFileEntry(item) {
    if (item.type && item.type !== 'FILE') return false;
    return item.isDirectory !== true && item.isFile !== false;
}

export function isSupportedImageFile(name) {
    const dot = name.lastIndexOf('.');
    if (dot < 0) return false;
    return IMAGE_EXTENSIONS.has(name.slice(dot).toLowerCase());
}

export function filterAndSortImageEntries(entries) {
    return entries
        .filter(item => isFileEntry(item) && isSupportedImageFile(entryName(item)))
        .sort((a, b) => entryName(a).localeCompare(entryName(b)));
}

export async function listFolderImages(folder) {
    const entries = await platform.readDirectory(folder);
    const images = filterAndSortImageEntries(entries);
    return Promise.all(images.map(item => platform.getJoinedPath(folder, item.entry)));
}
