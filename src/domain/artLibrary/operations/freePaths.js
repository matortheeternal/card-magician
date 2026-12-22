import platform from '../../../shared/platformAdapter.js';

function splitExtension(path) {
    const dot = path.lastIndexOf('.');
    const separator = path.lastIndexOf('/');
    if (dot <= separator + 1) return [path, ''];
    return [path.slice(0, dot), path.slice(dot)];
}

export function numberedPath(path, number) {
    if (number < 2) return path;
    const [stem, extension] = splitExtension(path);
    return `${stem} (${number})${extension}`;
}

export function pathKey(path) {
    return path.toLowerCase();
}

export function claimFreePath(path, taken) {
    let number = 1;
    while (taken.has(pathKey(numberedPath(path, number)))) number++;
    const free = numberedPath(path, number);
    taken.add(pathKey(free));
    return free;
}

export async function findFreePath(root, path, ownPath) {
    let number = 1;
    let candidate = path;
    while (pathKey(candidate) !== pathKey(ownPath)
        && await platform.checkFileExists(await root.filePath(candidate))) {
        number++;
        candidate = numberedPath(path, number);
    }
    return candidate;
}
