import EighthCardFrame from './EighthCardFrame.js';
import NyxTrim from '../../../M15/Frame/src/mixins/NyxTrim.js';
import MiracleTrim from './mixins/MiracleTrim.js';
import Tombstone from './mixins/Tombstone.js';

export default class StandardFrame extends EighthCardFrame.with(
    NyxTrim,
    MiracleTrim,
    Tombstone,
) {
    static matches() {
        return true;
    }

    /* --- FRAME --- */
    get frameId() {
        return 'standard';
    }

    resolveColored(folder, card, options) {
        return this.isWithoutColor && !this.isLand
            ? this.resolveColorKey(folder, 'a', options)
            : super.resolveColored(folder, card, options);
    }

    /* --- NYX TRIM --- */
    nyxImage(card) {
        const options = { ext: '.webp' };
        if (card.colorIdentity.isHybrid())
            return this.resolveColored(this.nyxFolder, card, options);
        const key = this.isArtifact || this.isWithoutColor ? 'a' : card.getCardColorKey();
        return this.resolveColorKey(this.nyxFolder, key, options);
    }

    get nyxShapeMasks() {
        return this.hasRing ? [`${this.frameBlendMaskFolder}/frame.webp`] : [];
    }

    async resolveNyxTrim(card) {
        if (!this.showNyxTrim) return null;
        const image = this.applyMasks(this.nyxImage(card), this.nyxShapeMasks);
        return this.background('nyx-trim', image);
    }
}
