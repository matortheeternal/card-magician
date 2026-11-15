import fs from 'node:fs/promises';
import path from 'node:path';
import { isInside } from '../../host/isInside.js';

export const READ = 'read';
export const WRITE = 'write';
export const REMOVE = 'remove';

const accessChecks = {
    [READ]: () => true,
    [WRITE]: root => root.writable,
    [REMOVE]: (root, target) => root.writable && target !== root.path
};

function accessDenied(filename) {
    const error = new Error(`Access denied: ${filename}`);
    error.code = 'ACCESS_DENIED';
    return error;
}

async function realpathOrNull(target) {
    try {
        return await fs.realpath(target);
    } catch (error) {
        if (['ENOENT', 'ENOTDIR'].includes(error.code)) return null;
        throw error;
    }
}

async function resolveReal(target) {
    const missing = [];
    let current = target;
    let real = await realpathOrNull(current);
    while (real === null) {
        missing.unshift(path.basename(current));
        current = path.dirname(current);
        real = await realpathOrNull(current);
    }
    return path.join(real, ...missing);
}

export default class PathPolicy {
    constructor(contentPath, roots) {
        this.contentPath = contentPath;
        this.roots = roots.toSorted((left, right) => {
            return right.path.length - left.path.length;
        });
    }

    static async create(contentPath, roots) {
        const resolved = [];
        for (const root of roots) {
            const real = await realpathOrNull(path.resolve(root.path));
            if (!real) {
                console.warn(`[server] Skipping missing folder: ${root.path}`);
                continue;
            }
            resolved.push({ ...root, path: real });
        }
        return new PathPolicy(contentPath, resolved);
    }

    absolute(filename) {
        if (typeof filename !== 'string' || !filename)
            throw new TypeError('A nonempty file path is required.');
        return path.resolve(this.contentPath, path.normalize(filename));
    }

    async authorize(filename, access = READ) {
        const absolute = this.absolute(filename);
        const real = await resolveReal(absolute);
        const root = this.roots.find(entry => isInside(entry.path, real));
        if (!root || !accessChecks[access](root, real)) throw accessDenied(filename);
        return absolute;
    }
}
