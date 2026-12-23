const BorderMixin = {
    get borderMaskFilename() {
        if (this.artSizeSettings.sideBlend)
            return this.showCrown ? 'puma_crown.webp' : 'puma.webp';
        return this.showCrown ? 'crown.webp' : 'base.webp';
    },

    get borderMaskFolder() {
        return 'mask/border';
    },

    get borderMaskUrl() {
        const borderMaskPath = `${this.borderMaskFolder}/${this.borderMaskFilename}`;
        return this.resolveAssetPath(borderMaskPath);
    },

    async resolveBorder(card) {
        const borderColor = activeGame.borderColors.colorFor(card.resolved.borderColor);
        const maskedImg = this.ctx.maskColor(this.borderMaskUrl, borderColor);
        return this.background('border', maskedImg);
    },
};

export default {
    group: 'frame',
    resolve: 'resolveBorder',
    mixin: BorderMixin
};
