const PumaTypeBarMixin = {
    get showPumaTypeBar() {
        return Boolean(this.artSizeSettings.pumaTypeBar);
    },

    get pumaTypeBarFolder() {
        return this.resolveAssetPath('element/puma');
    },

    async resolvePumaTypeBar(card) {
        if (!this.showPumaTypeBar) return null;
        const image = this.coloredBlend(this.pumaTypeBarFolder, card, {
            ext: '.webp',
            hasLandTemplates: true
        });
        return this.background('puma-type-bar', image);
    },
};

export default {
    group: 'frame',
    resolve: 'resolvePumaTypeBar',
    mixin: PumaTypeBarMixin
};
