import fs from 'node:fs/promises';
import path from 'node:path';

const PROJECT_EXTENSION = '.cmproj';
const MAX_SCAN_DEPTH = 2;
const MAX_NAME_LENGTH = 100;
const INVALID_NAME_CHARACTERS = /[<>:"/\\|?*\u0000-\u001f]/g;
const TRAILING_DOTS_AND_SPACES = /[. ]+$/;
const IGNORED_DIRECTORIES = new Set(['node_modules']);

function codedError(code, message) {
    return Object.assign(new Error(message), { code });
}

function isScannableDirectory(entry) {
    return entry.isDirectory()
        && !entry.name.startsWith('.')
        && !IGNORED_DIRECTORIES.has(entry.name);
}

function isProjectFile(entry) {
    return entry.isFile() && entry.name.endsWith(PROJECT_EXTENSION);
}

export function toSafeProjectName(name) {
    return String(name ?? '')
        .replace(INVALID_NAME_CHARACTERS, '')
        .trim()
        .slice(0, MAX_NAME_LENGTH)
        .replace(TRAILING_DOTS_AND_SPACES, '');
}

export default class ProjectLibrary {
    constructor(folders) {
        this.folders = folders.map(({ name, path: folderPath }) => {
            return { name, path: path.resolve(folderPath) };
        });
    }

    async list() {
        const projects = [];
        for (const folder of this.folders)
            await this.scan(folder, folder.path, 0, projects);
        return projects;
    }

    async readEntries(directory) {
        try {
            return await fs.readdir(directory, { withFileTypes: true });
        } catch {
            return [];
        }
    }

    async scan(folder, directory, depth, projects) {
        for (const entry of await this.readEntries(directory)) {
            const entryPath = path.join(directory, entry.name);
            if (isProjectFile(entry))
                projects.push(await this.describe(folder, entryPath));
            if (depth < MAX_SCAN_DEPTH && isScannableDirectory(entry))
                await this.scan(folder, entryPath, depth + 1, projects);
        }
    }

    async describe(folder, filename) {
        const { mtimeMs } = await fs.stat(filename);
        return {
            name: path.basename(filename, PROJECT_EXTENSION),
            path: filename,
            folder: folder.name,
            location: path.relative(folder.path, path.dirname(filename)),
            modifiedAt: mtimeMs
        };
    }

    async createPath(name) {
        const [folder] = this.folders;
        if (!folder)
            throw codedError('NO_PROJECT_FOLDER', 'No project folder is configured.');
        const safeName = toSafeProjectName(name);
        if (!safeName) throw codedError('INVALID_NAME', 'The project name is not valid.');
        const directory = path.join(folder.path, safeName);
        if (await fs.stat(directory).catch(() => null))
            throw codedError('EEXIST', `A project named "${safeName}" already exists.`);
        return path.join(directory, `${safeName}${PROJECT_EXTENSION}`);
    }
}
