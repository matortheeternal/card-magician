import platform from '../../shared/platformAdapter.js';

export default class CardFileDefinition {
    constructor(key, options = {}) {
        this.key = key;
        this.suffix = options.suffix || '';
        this.fieldPath = options.fieldPath;
        this.extension = options.extension;
    }

    getField(card) {
        return this.fieldPath?.reduce(
            (value, property) => value?.[property],
            card
        );
    }

    async filePathToUrl(filePath) {
        const { filename } = await platform.getPathParts(filePath);
        return `/project/cards/${encodeURIComponent(filename)}`;
    }

    /**
     * @abstract
     * @param filePath
     */
    async refresh(filePath) {}

    /**
     * @abstract
     * @param card
     * @param value
     */
    setFieldValue(card, value) {
        if (!this.fieldPath) return;
        throw new Error('Not implemented');
    }

    /**
     * @abstract
     * @param card
     * @returns {Promise<void>}
     */
    async clearFieldValue(card) {
        if (!this.fieldPath) return;
        throw new Error('Not implemented');
    }

    get ownerKey() {
        return this.fieldPath?.[0];
    }

    isCleared(card) {
        return false;
    }

    isDetached(card) {
        return Boolean(this.ownerKey) && !Object.hasOwn(card, this.ownerKey);
    }

    getFilename(card, extension) {
        return this.formatFilename(card.baseName, extension);
    }

    formatFilename(baseName, extension = this.extension) {
        return baseName + this.suffix + extension;
    }

    findFile(card, filesByName) {
        return filesByName.get(this.getFilename(card).toLowerCase());
    }
}

window.CardFileDefinition = CardFileDefinition;
