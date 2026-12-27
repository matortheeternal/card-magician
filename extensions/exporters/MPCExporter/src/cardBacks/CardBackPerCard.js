import CardBackLayout from './CardBackLayout.js';
import CardBackCopyArtifact from './CardBackCopyArtifact.js';
import MemoizedCardImageArtifact from './MemoizedCardImageArtifact.js';

function isDoubleFaced(baseCard) {
    return Boolean(baseCard.back);
}

export default class CardBackPerCard extends CardBackLayout {
    static matches() {
        return activeProject.cards.some(isDoubleFaced);
    }

    get cardBack() {
        return this._cardBack ??= this.renderCardBack();
    }

    async renderCardBack() {
        const canvas = await this.exporter.renderCardBack();
        if (!canvas) return null;
        return new MemoizedCardImageArtifact(null, 'back', canvas, this.exporter.config);
    }

    async *faceOutputs(card) {
        const baseCard = card.card.baseCard;
        if (card.faceKey !== 'front' || isDoubleFaced(baseCard)) return;
        const cardBack = await this.cardBack;
        if (!cardBack) return;
        const artifact = new CardBackCopyArtifact(baseCard, cardBack);
        yield { filePath: this.exporter.backPath(baseCard), artifact };
    }

    get outputCount() {
        return activeProject.cards.filter(card => !isDoubleFaced(card)).length;
    }
}
