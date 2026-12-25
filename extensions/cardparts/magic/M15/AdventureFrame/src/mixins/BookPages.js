import { oppositeCoords } from '../blendCoords.js';
import { pageTabs, resolvePageLayout } from '../pageLayout.js';

const PAGE_BLENDS = {
    first: [0.195, 0, 0.282, 0],
    second: [0.672, 0, 0.759, 0]
};
const VERTICAL_PAGE_BLEND = [0, 0.744, 0, 0.803];

const BookPagesMixin = {
    get isReversed() {
        return resolvePageLayout(this.card).isReversed;
    },

    get bookPageFolder() {
        return new URL('../../assets/book/page', import.meta.url).pathname;
    },

    pageBlendCoords(position) {
        if (this.isVerticalHybrid) return VERTICAL_PAGE_BLEND;
        const coords = PAGE_BLENDS[position];
        return this.isReversed ? oppositeCoords(coords) : coords;
    },

    resolveBookPage(position, subfolder, card) {
        const image = this.coloredBlend(`${this.bookPageFolder}/${subfolder}`, card, {
            ext: '.webp',
            hasLandTemplates: true,
            blendCoords: this.pageBlendCoords(position)
        });
        return this.background(`${position}-page`, image);
    },

    resolveBookPages(card) {
        return Promise.all([
            this.resolveBookPage('first', pageTabs(this.card), card.adventure),
            this.resolveBookPage('second', 'right', card)
        ]);
    }
};

export default {
    group: 'frame',
    resolve: 'resolveBookPages',
    mixin: BookPagesMixin
};
