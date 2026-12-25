import CardFrame from '../../../M15/Frame/src/CardFrame.js';
import Border from '../../../M15/Frame/src/mixins/Border.js';
import subcardCard from '../../../M15/Frame/src/subcardCard.js';
import FlipHalf from './FlipHalf.js';

const ART_SIZES = {
    standard: { width: 313, height: 181 },
};

export default class FlipFrame extends CardFrame.with(Border) {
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
        return 'flip';
    }

    createHalf(half) {
        return new FlipHalf(subcardCard(half, this.card), this.ctx);
    }

    /* --- BORDER --- */
    get borderMaskFilename() {
        return 'flip.webp';
    }
}
