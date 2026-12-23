const TrimMasksMixin = {
    beforeBuild() {
        this.numTrims = 0;
    },

    get trimMaskFilename() {
        if (this.artSizeSettings.sideBlend) return 'puma.webp';
        return 'standard.webp';
    },

    get trimMaskFolder() {
        const folder = this.numTrims > 0 ? 'doubletrim' : 'trim';
        this.numTrims += 1;
        return folder;
    },

    get trimMaskUrl() {
        const trimMaskPath = `mask/${this.trimMaskFolder}/${this.trimMaskFilename}`;
        return this.resolveAssetPath(trimMaskPath);
    },

    maskTrim(image) {
        const masked = this.ctx.maskImage(image, this.trimMaskUrl);
        if (!this.isClearTops) return masked;
        const clearTopsMask = this.resolveAssetPath('mask/frame/clear_tops.webp');
        return this.ctx.maskImage(masked, clearTopsMask);
    },
};

export default { mixin: TrimMasksMixin };
