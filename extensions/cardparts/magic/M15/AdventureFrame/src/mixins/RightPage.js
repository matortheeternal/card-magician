import { resolvePageLayout } from '../pageLayout.js';

const RightPageMixin = {
    get showRightPage() {
        return !resolvePageLayout(this.card).pageStyle.includes('omen');
    },

    get rightPageUrl() {
        return this.resolveAdventureAssetPath('page/blank');
    },

    async resolveRightPage(card) {
        if (!this.showRightPage) return null;
        const image = this.coloredBlend(this.rightPageUrl, card, {
            hybridMode: 'first',
            ext: '.webp'
        });
        return this.background('right-page', image, 2);
    }
};

export default {
    group: 'pages',
    resolve: 'resolveRightPage',
    mixin: RightPageMixin
};
