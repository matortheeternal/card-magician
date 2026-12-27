import platform from '../../shared/platformAdapter.js';

export default class CardFiles {
    constructor(card, definitions = {}) {
        this.paths = new Map();
        this.card = card;
        this.definitions = definitions;
    }

    get(key) {
        return this.paths.get(key);
    }

    has(key) {
        return this.paths.has(key);
    }

    async set(key, filePath) {
        const def = this.resolveDefinition(key);
        this.paths.set(key, filePath);
        await def.refresh(filePath);
        await def.setFieldValue(this.card, filePath);
    }

    clear(key) {
        this.paths.delete(key);
    }

    detach() {
        this.paths.clear();
    }

    get entries() {
        return this.paths.entries();
    }

    get fields() {
        const results = [];
        for (const def of this.definitions) {
            const field = def.getField(this.card);
            if (field) results.push([def.key, field]);
        }
        return results;
    }

    get artImages() {
        return this.definitions
            .filter(def => def.holdsArt)
            .map(def => def.getField(this.card))
            .filter(Boolean);
    }

    get clearedKeys() {
        return this.definitions
            .filter(def => this.has(def.key) && this.isCleared(def))
            .map(def => def.key);
    }

    isCleared(def) {
        return def.isCleared(this.card) || def.isDetached(this.card);
    }

    get cardsFolderPath() {
        return window.activeProject.cardsFolderPath;
    }

    async getCanonicalPath(key, extension) {
        const def = this.resolveDefinition(key);
        const filename = def.getFilename(this.card, extension);
        return await platform.getJoinedPath(this.cardsFolderPath, filename);
    }

    async moveToCanonicalPath(key) {
        const oldFilePath = this.get(key);
        if (!oldFilePath) return;
        const { extension } = await platform.getPathParts(oldFilePath);
        const newFilePath = await this.getCanonicalPath(key, extension || undefined);
        if (newFilePath === oldFilePath) return;
        if (newFilePath === await platform.getJoinedPath(oldFilePath)) return;
        await platform.moveFile(oldFilePath, newFilePath);
        await this.set(key, newFilePath);
    }

    async load(filesByName) {
        for (const def of this.definitions) {
            const filePath = def.findFile(this.card, filesByName);
            if (!filePath) continue;
            this.paths.set(def.key, filePath);
            await def.setFieldValue(this.card, filePath);
        }
    }

    async remove(key) {
        const def = this.resolveDefinition(key);
        const filePath = this.get(key);
        if (filePath) await platform.rmrf(filePath);
        this.paths.delete(key);
        def.clearFieldValue(this.card);
    }

    resolveDefinition(key) {
        const def = this.definitions.find(def => def.key === key);
        if (def) return def;
        throw new Error(`Unknown card file definition: ${key}`);
    }

}
