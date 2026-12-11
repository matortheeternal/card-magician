import platform from '../../shared/platformAdapter.js';
import YAMLSerializer from './serializers/YAMLSerializer.js';
import { readFileEntries } from '../../shared/fsUtils.js';
import { claimBaseName } from './cardNamer.js';

const EXTENSION_PATTERN = /\.[^.]*$/;
const SUFFIX_SEPARATOR = ' - ';

function toUsedBaseName(entry) {
    return entry.replace(EXTENSION_PATTERN, '').split(SUFFIX_SEPARATOR)[0].toLowerCase();
}

function withoutSequence(card) {
    const data = { ...card };
    delete data.sequence;
    return data;
}

export default class CardMoveTarget {
    constructor(filePath, data, cardsFolderPath, usedBaseNames) {
        this.filePath = filePath;
        this.data = data;
        this.cardsFolderPath = cardsFolderPath;
        this.usedBaseNames = usedBaseNames;
    }

    static async load(filePath) {
        const data = await YAMLSerializer.load(filePath);
        const folderPath = await platform.getParentPath(filePath);
        const cardsFolderPath = await platform.getJoinedPath(folderPath, 'cards');
        const entries = await readFileEntries(cardsFolderPath);
        const usedBaseNames = entries.map(({ entry }) => toUsedBaseName(entry));
        return new this(filePath, data ?? {}, cardsFolderPath, usedBaseNames);
    }

    get title() {
        return this.data.title;
    }

    get game() {
        return this.data.game;
    }

    get isActiveProject() {
        return this.filePath === activeProject.filePath;
    }

    get recentEntry() {
        return { filePath: this.filePath, title: this.title };
    }

    async getTargetPath(card, key, baseName, sourcePath) {
        const definition = card.files.resolveDefinition(key);
        const extension = sourcePath
            ? (await platform.getPathParts(sourcePath)).extension || undefined
            : undefined;
        const filename = definition.formatFilename(baseName, extension);
        return platform.getJoinedPath(this.cardsFolderPath, filename);
    }

    async writeData(card, baseName, writtenPaths) {
        const targetPath = await this.getTargetPath(card, 'data', baseName);
        writtenPaths.push(targetPath);
        await YAMLSerializer.save(targetPath, withoutSequence(card));
    }

    async copyFiles(card, baseName, writtenPaths) {
        for (const [key, sourcePath] of card.files.entries) {
            if (key === 'data') continue;
            const targetPath = await this.getTargetPath(card, key, baseName, sourcePath);
            writtenPaths.push(targetPath);
            await platform.copyFile(sourcePath, targetPath);
        }
    }

    async removeFiles(paths) {
        for (const path of paths) await platform.rmrf(path);
    }

    async receive(card) {
        const baseName = claimBaseName(card.name, this.usedBaseNames);
        const writtenPaths = [];
        try {
            await platform.createDirectory(this.cardsFolderPath);
            await this.writeData(card, baseName, writtenPaths);
            await this.copyFiles(card, baseName, writtenPaths);
        } catch (error) {
            await this.removeFiles(writtenPaths);
            throw error;
        }
    }
}
