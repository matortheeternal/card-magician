import { getPropertyWriter } from './propertyWriters.js';

const WEB_SET_PROPERTIES = [
    'game',
    'title',
    'author',
    'description',
    'setCode',
    'language',
    'legalText',
    'illustrator',
    'designer',
    'footnote',
    'symbol',
];

export default class WebArtifact extends ExportArtifact {
    constructor(config, project = window.activeProject) {
        super();
        this.baseUrl = config.baseUrl;
        this.imageBaseUrl = config.imageBaseUrl;
        this.project = project;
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
        const imageExports = this.project.exportInfo[card.baseName]?.imageExports;
        const imageUrls = {};
        for (const [key, { filePath, hash }] of Object.entries(imageExports ?? {}))
            imageUrls[key] = `${filePath}?h=${hash.slice(0, 8)}`;
        return imageUrls;
    }

    exportSetMetadata() {
        const metadata = {};
        for (const key of WEB_SET_PROPERTIES) {
            if (this.project[key] !== undefined)
                metadata[key] = this.project[key];
        }
        return metadata;
    }

    get cards() {
        return this.project.cards.map(card => {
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
        const result = {
            ...this.exportSetMetadata(),
            cards: this.cards,
            baseUrl: this.baseUrl
        };
        if (this.imageBaseUrl) result.imageBaseUrl = this.imageBaseUrl;
        return result;
    }

    async toBuffer() {
        return JSON.stringify(this.set);
    }
}
