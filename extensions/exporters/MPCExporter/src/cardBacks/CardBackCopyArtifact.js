export default class CardBackCopyArtifact extends ExportArtifact {
    faceKey = 'back';

    constructor(baseCard, cardBack) {
        super();
        this.baseCard = baseCard;
        this.cardBack = cardBack;
    }

    get card() {
        return this.baseCard;
    }

    get savesInBackground() {
        return true;
    }

    hash() {
        return this.cardBack.hash();
    }

    toBuffer() {
        return this.cardBack.toBuffer();
    }
}
