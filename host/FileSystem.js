import fs from 'node:fs/promises';
import { stat } from 'node:fs';
import path from 'node:path';
import { writeFile } from './atomicFile.js';

const MISSING_CODES = ['ENOENT', 'ENOTDIR'];

function ignoreMissing(error) {
    if (MISSING_CODES.includes(error.code)) return null;
    throw error;
}

async function directoryUsage(directory) {
    const entries = await fs.readdir(directory, { withFileTypes: true, recursive: true });
    const files = entries.filter(entry => entry.isFile());
    const sizes = await Promise.all(files.map(async entry => {
        const stats = await fs.stat(path.join(entry.parentPath, entry.name));
        return stats.size;
    }));
    const size = sizes.reduce((total, fileSize) => total + fileSize, 0);
    return { size, fileCount: files.length };
}

export async function renameOrCopy(source, target, rename = fs.rename) {
    try {
        await rename(source, target);
    } catch (error) {
        if (error.code !== 'EXDEV') throw error;
        const options = { recursive: true, errorOnExist: true, force: false };
        await fs.cp(source, target, options);
        await fs.rm(source, { recursive: true });
    }
}

export default class FileSystem {
    constructor(contentPath) {
        this.contentPath = contentPath;
    }

    absolute(filename) {
        if (typeof filename !== 'string' || !filename)
            throw new TypeError('A nonempty file path is required.');
        const normalized = path.normalize(filename);
        return path.resolve(this.contentPath, normalized);
    }

    async readDirectory(filename, { recursive = false } = {}) {
        const base = this.absolute(filename);
        const entries = await fs.readdir(base, { withFileTypes: true, recursive });
        return entries.map(entry => {
            const relative = path.relative(base, path.join(entry.parentPath, entry.name));
            return {
                entry: relative.replaceAll(path.sep, '/'),
                path: path.join(filename, relative).replaceAll(path.sep, '/'),
                type: entry.isDirectory() ? 'DIRECTORY' : 'FILE'
            };
        });
    }

    readFile(filename) {
        return fs.readFile(this.absolute(filename), 'utf8');
    }

    writeFile(filename, data) {
        return writeFile(this.absolute(filename), data);
    }

    async readBinaryFile(filename) {
        return new Uint8Array(await fs.readFile(this.absolute(filename)));
    }

    writeBinaryFile(filename, data) {
        return this.writeFile(filename, Buffer.from(data));
    }

    async getDiskUsage(filename) {
        const target = this.absolute(filename);
        const stats = await fs.stat(target).catch(ignoreMissing);
        if (!stats) return { size: 0, fileCount: 0 };
        if (stats.isFile()) return { size: stats.size, fileCount: 1 };
        return directoryUsage(target);
    }

    async getStats(filename) {
        const stats = await fs.stat(this.absolute(filename));
        return {
            isFile: stats.isFile(), isDirectory: stats.isDirectory(), size: stats.size,
            createdAt: stats.birthtimeMs, modifiedAt: stats.mtimeMs
        };
    }

    checkPath(filename, matches) {
        const target = this.absolute(filename);
        return new Promise((resolve, reject) => {
            stat(target, (error, stats) => {
                if (!error) return resolve(matches(stats));
                if (['ENOENT', 'ENOTDIR'].includes(error.code)) return resolve(false);
                reject(error);
            });
        });
    }

    checkFileExists(filename) {
        return this.checkPath(filename, stats => stats.isFile());
    }

    checkFolderExists(filename) {
        return this.checkPath(filename, stats => stats.isDirectory());
    }

    getAbsolutePath(filename) {
        return this.absolute(filename);
    }

    getJoinedPath(...parts) {
        return path.join(...parts);
    }

    getPathParts(filename) {
        const { dir, base, name, ext } = path.parse(filename);
        return { parentPath: dir, filename: base, stem: name, extension: ext };
    }

    async moveFile(source, destination) {
        const target = this.absolute(destination);
        await fs.mkdir(path.dirname(target), { recursive: true });
        await renameOrCopy(this.absolute(source), target);
    }

    copyFile(source, destination) {
        return fs.cp(this.absolute(source), this.absolute(destination), {
            recursive: true
        });
    }

    createDirectory(filename) {
        return fs.mkdir(this.absolute(filename), { recursive: true });
    }

    rmrf(filename) {
        return fs.rm(this.absolute(filename), { recursive: true, force: true });
    }
}
