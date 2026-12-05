import { getPropertyWriter } from './propertyWriters.js';

export default class WebArtifact extends ExportArtifact {
    constructor(config) {
        super();
        this.baseUrl = config.baseUrl;
    }

    exportCardFace(card, faceKey) {
        return Object.entries(card[faceKey]).reduce((output, [key, value]) => {
            const writer = getPropertyWriter(value);
            const outValue = writer.write(value);
            if (outValue) output[key] = outValue;
            return output;
        }, {});
    }

    exportImageUrls(card) {
        const imageExports = activeProject.exportInfo[card.baseName]?.imageExports;
        const imageUrls = {};
        for (const [key, { filePath, hash }] of Object.entries(imageExports ?? {}))
            imageUrls[key] = `${filePath}?h=${hash.slice(0, 8)}`;
        return imageUrls;
    }

    get cards() {
        return window.activeProject.cards.map(card => {
            const resolved = card.resolve();
            const exportedCard = { ...resolved };
            exportedCard.front = this.exportCardFace(resolved, 'front');
            if (resolved.back)
                exportedCard.back = this.exportCardFace(resolved, 'back');
            exportedCard.imageExports = this.exportImageUrls(card);
            return exportedCard;
        });
    }

    get set() {
        return {
            ...window.activeProject,
            cards: this.cards,
            baseUrl: this.baseUrl
        };
    }

    async toBuffer() {
        return JSON.stringify(this.set);
    }
}
