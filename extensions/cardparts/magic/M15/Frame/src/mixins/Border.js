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

    get borderMask() {
        return this.borderMaskUrl;
    },

    get borderCutMasks() {
        if (!this.hasNotchedFrame) return [];
        return [this.resolveAssetPath('mask/border cut/notched.webp')];
    },

    async resolveBorder(card) {
        const borderColor = activeGame.borderColors.colorFor(card.resolved.borderColor);
        const maskedImg = this.ctx.maskColor(this.borderMask, borderColor);
        const image = this.applyMasks(maskedImg, this.borderCutMasks);
        return this.background('border', image);
    },
};

export default {
    group: 'frame',
    resolve: 'resolveBorder',
    mixin: BorderMixin
};
