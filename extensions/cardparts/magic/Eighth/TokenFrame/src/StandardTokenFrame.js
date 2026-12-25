import EighthTokenFrame from './EighthTokenFrame.js';
import NyxTrim from '../../../M15/Frame/src/mixins/NyxTrim.js';

export default class StandardTokenFrame extends EighthTokenFrame.with(NyxTrim) {
    static matches() {
        return true;
    }

    resolveColored(folder, card, options) {
        if (this.isWithoutColor && !this.isLand)
            return this.resolveColorKey(folder, 'c', options);
        return super.resolveColored(folder, card, options);
    }

    get nyxFolder() {
        return this.resolveTokenAssetPath(`element/nyx/${this.frameHeight}`);
    }

    nyxImage(card) {
        const options = { ext: '.webp' };
        if (card.colorIdentity.isHybrid())
            return this.resolveColored(this.nyxFolder, card, options);
        const key = this.isArtifact || this.isWithoutColor ? 'a' : card.getCardColorKey();
        return this.resolveColorKey(this.nyxFolder, key, options);
    }

    async resolveNyxTrim(card) {
        if (!this.showNyxTrim) return null;
        return this.background('nyx-trim', this.nyxImage(card));
    }
}
