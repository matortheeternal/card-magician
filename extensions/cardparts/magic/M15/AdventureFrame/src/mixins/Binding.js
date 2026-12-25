import { resolvePageLayout } from '../pageLayout.js';

const BindingMixin = {
    get showBinding() {
        return !resolvePageLayout(this.card).pageStyle.includes('omen');
    },

    get bindingUrl() {
        return this.resolveAdventureAssetPath('binding');
    },

    async resolveBinding(card) {
        if (!this.showBinding) return null;
        const image = this.coloredBlend(this.bindingUrl, card);
        return this.background('binding', image, 1);
    }
};

export default {
    group: 'pages',
    resolve: 'resolveBinding',
    mixin: BindingMixin
};
