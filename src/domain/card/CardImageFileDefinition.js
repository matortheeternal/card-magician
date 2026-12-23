import CardFileDefinition from './CardFileDefinition.js';
import ImageFieldValue from './ImageFieldValue.js';
import { IMAGE_EXTENSIONS, imageExtensionForData } from '../../shared/imageUtils.js';

export default class CardImageFileDefinition extends CardFileDefinition {
    constructor(key, options = {}) {
        super(key, options);
        this.fieldPath ||= key.split('.');
        this.extension ||= '.jpg';
    }

    get holdsArt() {
        return true;
    }

    get extensions() {
        const others = IMAGE_EXTENSIONS.filter(ext => ext !== this.extension);
        return [this.extension, ...others];
    }

    findFile(card, filesByName) {
        for (const extension of this.extensions) {
            const filename = this.getFilename(card, extension).toLowerCase();
            const match = filesByName.get(filename);
            if (match) return match;
        }
    }

    isCleared(card) {
        const field = this.getField(card);
        return field instanceof ImageFieldValue && !field.imageUrl;
    }

    extensionForData(data) {
        return imageExtensionForData(data, this.extension);
    }

    async setFieldValue(card, value) {
        const field = this.getField(card);
        if (!field) return;
        if (field.imageUrl?.startsWith('blob:')) return;
        field.imageUrl = await this.filePathToUrl(value);
    }

    async clearFieldValue(card) {
        const field = this.getField(card);
        if (!field) return;
        field.imageUrl = null;
    }

    async refresh(filePath) {
        const url = await this.filePathToUrl(filePath);
        if (!url) return;
        await fetch(url, { cache: 'no-cache' });
    }
}

window.CardImageFileDefinition = CardImageFileDefinition;
