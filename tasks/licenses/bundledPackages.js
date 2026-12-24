import path from 'node:path';

const NODE_MODULES = 'node_modules/';

function packagePath(inputPath) {
    const normalized = inputPath.replaceAll('\\', '/');
    const start = normalized.lastIndexOf(NODE_MODULES);
    if (start === -1) return null;
    const prefixLength = start + NODE_MODULES.length;
    const segments = normalized.slice(prefixLength).split('/');
    const nameLength = segments[0].startsWith('@') ? 2 : 1;
    return normalized.slice(0, prefixLength) + segments.slice(0, nameLength).join('/');
}

export function bundledPackageDirs(metafile, rootDir) {
    const dirs = Object.keys(metafile.inputs)
        .map(packagePath)
        .filter(Boolean)
        .map(dir => path.resolve(rootDir, dir));
    return [...new Set(dirs)];
}
