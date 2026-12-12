import fs from 'node:fs/promises';
import path from 'node:path';

const TEST_FOLDER = '.tests';
const WEBP_EXTENSION = '.webp';
const DIFF_SUFFIX = '.diff.png';
const CONTENT_TYPES = {
    expected: 'image/webp',
    actual: 'image/webp',
    diff: 'image/png'
};

async function readEntries(folderPath) {
    try {
        return await fs.readdir(folderPath, { withFileTypes: true });
    } catch (error) {
        if (error.code === 'ENOENT') return [];
        throw error;
    }
}

async function findTestFolders(folderPath) {
    const folders = [];
    for (const entry of await readEntries(folderPath)) {
        if (!entry.isDirectory()) continue;
        const childPath = path.join(folderPath, entry.name);
        if (entry.name === TEST_FOLDER) {
            folders.push(childPath);
            continue;
        }
        folders.push(...await findTestFolders(childPath));
    }
    return folders;
}

async function fileExists(filePath) {
    try {
        await fs.access(filePath);
        return true;
    } catch (error) {
        if (error.code === 'ENOENT') return false;
        throw error;
    }
}

async function readFileOrNull(filePath) {
    try {
        return await fs.readFile(filePath);
    } catch (error) {
        if (error.code === 'ENOENT') return null;
        throw error;
    }
}

async function removeFile(filePath) {
    await fs.rm(filePath, { force: true });
}

function toPosix(filePath) {
    return filePath.split(path.sep).join('/');
}

function matchesTemplate(templateId, filter) {
    return !filter || templateId === filter || templateId.startsWith(`${filter}/`);
}

function compareItems(a, b) {
    return a.templateId.localeCompare(b.templateId) || a.name.localeCompare(b.name);
}

function serializeItem(item) {
    return {
        id: item.id,
        templateId: item.templateId,
        name: item.name,
        kind: item.kind,
        status: item.status,
        hasExpected: item.hasExpected,
        hasDiff: item.hasDiff
    };
}

export default class TemplateReviewStore {
    constructor(templatesRoot, templateFilter = '') {
        this.templatesRoot = path.resolve(templatesRoot);
        this.templateFilter = templateFilter;
        this.items = new Map();
    }

    async scan() {
        const previous = this.items;
        const next = new Map();
        const folders = await findTestFolders(this.templatesRoot);
        for (const testFolder of folders)
            await this.scanTestFolder(testFolder, previous, next);
        this.items = new Map(
            [...next.values()].sort(compareItems).map(item => [item.id, item])
        );
        return this.list();
    }

    async scanTestFolder(testFolder, previous, next) {
        const templateDir = path.dirname(testFolder);
        const templateId = toPosix(path.relative(this.templatesRoot, templateDir));
        if (!matchesTemplate(templateId, this.templateFilter)) return;
        const outputDir = path.join(testFolder, 'output');
        const entries = await readEntries(outputDir);
        const webpFiles = entries
            .filter(entry => entry.isFile() && entry.name.endsWith(WEBP_EXTENSION))
            .map(entry => entry.name)
            .sort();
        for (const fileName of webpFiles)
            await this.registerOutput(templateId, testFolder, fileName, previous, next);
        this.retainApproved(templateId, previous, next);
    }

    async registerOutput(templateId, testFolder, fileName, previous, next) {
        const name = fileName.slice(0, -WEBP_EXTENSION.length);
        const id = `${templateId}/${name}`;
        const expectedPath = path.join(testFolder, 'expected', fileName);
        const actualPath = path.join(testFolder, 'output', fileName);
        const diffPath = path.join(testFolder, 'output', `${name}${DIFF_SUFFIX}`);
        const [hasExpected, hasDiff] = await Promise.all([
            fileExists(expectedPath),
            fileExists(diffPath)
        ]);
        const prior = previous.get(id);
        const status = prior?.status === 'flagged' ? 'flagged' : 'pending';
        next.set(id, {
            id,
            templateId,
            name,
            kind: hasExpected ? 'changed' : 'new',
            status,
            hasExpected,
            hasDiff,
            expectedPath,
            actualPath,
            diffPath,
            backup: null
        });
    }

    retainApproved(templateId, previous, next) {
        for (const item of previous.values()) {
            if (item.templateId !== templateId) continue;
            if (item.status !== 'approved' || next.has(item.id)) continue;
            next.set(item.id, item);
        }
    }

    list() {
        return [...this.items.values()].map(serializeItem);
    }

    requireItem(id) {
        const item = this.items.get(id);
        if (!item) throw new Error(`Unknown review item: ${id}`);
        return item;
    }

    async getImage(id, variant) {
        const contentType = CONTENT_TYPES[variant];
        if (!contentType) throw new Error(`Unsupported image variant: ${variant}`);
        const item = this.requireItem(id);
        const buffer = await this.readVariantBuffer(item, variant);
        if (!buffer) return null;
        return { buffer, contentType };
    }

    async readVariantBuffer(item, variant) {
        if (item.backup) return item.backup[variant];
        const paths = {
            expected: item.expectedPath,
            actual: item.actualPath,
            diff: item.diffPath
        };
        return readFileOrNull(paths[variant]);
    }

    async approve(id) {
        const item = this.requireItem(id);
        if (item.status === 'approved') return serializeItem(item);
        const [expected, actual, diff] = await Promise.all([
            readFileOrNull(item.expectedPath),
            readFileOrNull(item.actualPath),
            readFileOrNull(item.diffPath)
        ]);
        if (!actual) throw new Error(`Missing output image for ${id}`);
        item.backup = { expected, actual, diff };
        await fs.mkdir(path.dirname(item.expectedPath), { recursive: true });
        await fs.writeFile(item.expectedPath, actual);
        await Promise.all([removeFile(item.actualPath), removeFile(item.diffPath)]);
        item.status = 'approved';
        return serializeItem(item);
    }

    async restoreBackup(item) {
        if (!item.backup) return;
        const { expected, actual, diff } = item.backup;
        await fs.mkdir(path.dirname(item.actualPath), { recursive: true });
        await fs.writeFile(item.actualPath, actual);
        if (diff) await fs.writeFile(item.diffPath, diff);
        await this.restoreExpected(item.expectedPath, expected);
        item.backup = null;
    }

    async restoreExpected(expectedPath, expectedBuffer) {
        if (expectedBuffer) {
            await fs.writeFile(expectedPath, expectedBuffer);
            return;
        }
        await removeFile(expectedPath);
    }

    async flag(id) {
        const item = this.requireItem(id);
        if (item.status === 'approved') await this.restoreBackup(item);
        item.status = 'flagged';
        return serializeItem(item);
    }

    async reset(id) {
        const item = this.requireItem(id);
        if (item.status === 'approved') await this.restoreBackup(item);
        item.status = 'pending';
        return serializeItem(item);
    }
}
