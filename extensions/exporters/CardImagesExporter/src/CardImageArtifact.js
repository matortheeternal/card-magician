const MIME_TYPES = {
    jpg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
};

export default class CardImageArtifact extends ExportArtifact {
    constructor(baseCard, faceKey, cardCanvas, config) {
        super();
        this.baseCard = baseCard;
        this.faceKey = faceKey;
        this.cardCanvas = cardCanvas;
        this.config = config;
    }

    get card() {
        return this.baseCard;
    }

    // The canvas is this card's own, so saving it can't race the next render.
    get savesInBackground() {
        return true;
    }

    get imageType() {
        return MIME_TYPES[this.config.imageType];
    }

    get imageQuality() {
        return parseFloat(this.config.quality);
    }

    async hash() {
        return ExportArtifact.hashCanvas(this.cardCanvas);
    }

    async toBuffer() {
        const { cardCanvas, imageType, imageQuality } = this;
        return ExportArtifact.encodeCanvas(cardCanvas, imageType, imageQuality);
    }
}
