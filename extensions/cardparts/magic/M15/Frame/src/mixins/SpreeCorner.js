const SpreeCornerMixin = {
    get hasNameBarOnFrame() {
        if (this.isClearTops) return false;
        return !this.isExpanded || Boolean(this.artSizeSettings.sideBlend);
    },

    get showSpreeCorner() {
        return this.card.spreeStyle === 'standard' && this.hasNameBarOnFrame;
    },

    get spreeCornerMasks() {
        if (!this.showCrown) return [];
        return [this.resolveAssetPath('mask/spree/namebar.webp')];
    },

    async resolveSpreeCorner(card) {
        if (!this.showSpreeCorner) return null;
        const image = this.coloredBlend(this.resolveAssetPath('element/spree'), card, {
            ext: '.webp',
            blendMaskFolder: this.resolveAssetPath('mask/spree')
        });
        const maskedImage = this.applyMasks(image, this.spreeCornerMasks);
        return this.background('spree-corner', maskedImage);
    },
};

export default {
    group: 'frame',
    resolve: 'resolveSpreeCorner',
    mixin: SpreeCornerMixin
};
