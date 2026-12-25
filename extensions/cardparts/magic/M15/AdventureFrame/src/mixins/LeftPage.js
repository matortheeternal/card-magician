import { resolvePageLayout } from '../pageLayout.js';

const LeftPageMixin = {
    get leftPageUrl() {
        const leftPagePath = `page/${resolvePageLayout(this.card).pageStyle}`;
        return this.resolveAdventureAssetPath(leftPagePath);
    },

    async resolveLeftPage(card) {
        const image = this.coloredBlend(this.leftPageUrl, card.adventure, {
            hybridMode: 'first',
            ext: '.webp'
        });
        return this.background('left-page', image, 2);
    },
};

export default {
    group: 'pages',
    resolve: 'resolveLeftPage',
    mixin: LeftPageMixin
};
