import BorderlessFrame from '../../Frame/src/BorderlessFrame.js';
import { pageTabs } from './pageLayout.js';

const PAGES = { group: 'frame', resolve: 'resolveBorderlessPages' };
const PAGE_BLENDS = {
    first: [0.195, 0, 0.282, 0],
    second: [0.672, 0, 0.759, 0]
};
const VERTICAL_PAGE_BLEND = [0, 0.744, 0, 0.803];

function opposite([x1, y1, x2, y2]) {
    return [x2, y1, x1, y2];
}

export default class AdventureBorderlessFrame extends BorderlessFrame {
    static matches(card) {
        return card.artSize === 'borderless' && card.frame !== 'spotlight';
    }

    get mixins() {
        return [PAGES, ...super.mixins];
    }

    resolveBorderlessPath(path) {
        return new URL(`../assets/borderless/${path}`, import.meta.url).pathname;
    }

    get frameId() {
        return this.isReversed ? 'reversed' : 'adventure';
    }

    get isReversed() {
        return this.card.frame === 'reversed';
    }

    get lookFolder() {
        return 'borderless dark';
    }

    get barLook() {
        return this.isLand ? 'land' : 'spell';
    }

    get isNotched() {
        return false;
    }

    /* --- BORDER --- */
    get borderMaskUrl() {
        return this.resolveBorderlessPath(`mask/border/${this.borderMaskFilename}`);
    }

    /* --- FRAME --- */
    get frameFolder() {
        const shape = this.stampShape ?? 'standard';
        return this.resolveBorderlessPath(`frame/${this.barLook}/${shape}`);
    }

    get frameBlendMaskFolder() {
        return this.resolveBorderlessPath(`mask/${this.barLook}`);
    }

    get isColorlessLand() {
        return this.isLand && !this.card.colorIdentity?.colors?.length;
    }

    get frameHasLandTemplates() {
        return this.isColorlessLand;
    }

    /* --- PAGES --- */
    getColorSplitMask(options) {
        return options.blendCoords ? null : super.getColorSplitMask(options);
    }

    pageBlendCoords(position) {
        if (this.isVerticalHybrid) return VERTICAL_PAGE_BLEND;
        const coords = PAGE_BLENDS[position];
        return this.isReversed ? opposite(coords) : coords;
    }

    resolvePage(name, folder, card) {
        const pageFolder = this.resolveBorderlessPath(`page/${folder}`);
        const image = this.coloredBlend(pageFolder, card, {
            ext: '.webp',
            hasLandTemplates: true,
            blendCoords: this.pageBlendCoords(name)
        });
        return this.background(`${name}-page`, image);
    }

    resolveBorderlessPages(card) {
        return Promise.all([
            this.resolvePage('first', pageTabs(this.card), card.adventure),
            this.resolvePage('second', 'right', card)
        ]);
    }
}
