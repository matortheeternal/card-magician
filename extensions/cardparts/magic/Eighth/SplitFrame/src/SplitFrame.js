import CardFrame from '../../../M15/Frame/src/CardFrame.js';
import Border from '../../../M15/Frame/src/mixins/Border.js';
import subcardCard from '../../../M15/Frame/src/subcardCard.js';
import SplitHalf from './SplitHalf.js';

const ART_SIZES = {
    standard: { width: 432, height: 152 },
};

export default class SplitFrame extends CardFrame.with(Border) {
    static matches() {
        return true;
    }

    resolveAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    get artSizes() {
        return ART_SIZES;
    }

    get frameId() {
        return 'split';
    }

    get halfFrameClass() {
        return SplitHalf;
    }

    createHalf(half) {
        return new this.halfFrameClass(subcardCard(half, this.card), this.ctx);
    }

    /* --- BORDER --- */
    get borderMaskFilename() {
        return 'split.webp';
    }
}
