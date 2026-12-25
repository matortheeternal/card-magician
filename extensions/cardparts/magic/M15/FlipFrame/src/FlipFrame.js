import coloredAsset from '../../Color/src/coloredAsset.js';
import CardFrame from '../../Frame/src/CardFrame.js';
import Border from '../../Frame/src/mixins/Border.js';
import PT from '../../Frame/src/mixins/PT.js';
import StampBacking from '../../Frame/src/mixins/StampBacking.js';
import TopFrame from '../../AftermathFrame/src/mixins/TopFrame.js';
import BottomFrame from '../../AftermathFrame/src/mixins/BottomFrame.js';

const ART_SIZES = {
    standard: { width: 319, height: 174 },
};

export default class FlipFrame extends CardFrame.with(
    TopFrame,
    BottomFrame,
    Border,
    PT,
    StampBacking,
) {
    static matches() {
        return true;
    }

    resolveFlipAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    get artSizes() {
        return ART_SIZES;
    }

    get footerOverBorder() {
        return true;
    }

    /* --- HALVES --- */
    resolveHalfFrame(side, half) {
        const frameFolder = this.resolveFlipAssetPath(`frame/${side}`);
        const halfFrame = this.forSubcard(half);
        const image = halfFrame.coloredBlend(frameFolder, halfFrame.card, {
            ext: '.webp',
            blendMaskFolder: this.resolveFlipAssetPath(`mask/${side}`),
            hasLandTemplates: true
        });
        return this.background(`${side}-frame`, image);
    }

    /* --- BORDER --- */
    get borderMaskUrl() {
        return this.resolveFlipAssetPath('mask/border/base.webp');
    }

    /* --- PT --- */
    getPtPath(card) {
        const folder = this.resolveFlipAssetPath(`element/pt/${card.id}`);
        const pathFor = key => `${folder}/${key}.webp`;
        return coloredAsset(this.ctx, this.getPtKey(card), pathFor);
    }
}
