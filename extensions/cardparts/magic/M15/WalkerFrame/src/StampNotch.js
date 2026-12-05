const StampNotchMixin = {
    get stampNotchShape() {
        return this.card.resolvedStamp?.backing;
    },

    get stampNotchFolder() {
        return this.resolveWalkerAssetPath(`element/stamp/${this.stampNotchShape}`);
    },

    get stampNotchMaskUrl() {
        return this.resolveWalkerAssetPath(`mask/stamp/${this.stampNotchShape}.png`);
    },

    get stampNotchFillUrl() {
        const fill = `fill/${this.frameHeight}/${this.frameMaskFilename}`;
        return `${this.stampNotchFolder}/${fill}`;
    },

    maskFrame(image) {
        const masked = this.ctx.maskImage(image, this.frameMaskUrl);
        if (!this.stampNotchShape) return masked;
        return this.ctx.maskImage(masked, this.stampNotchMaskUrl);
    },

    async resolveStampNotch(card) {
        if (!this.stampNotchShape) return null;
        const pinline = this.coloredBlend(this.stampNotchFolder, card, {
            ext: '.png',
            blendMaskFolder: this.frameBlendMaskFolder
        });
        return [
            await this.background('stamp-notch-fill', this.stampNotchFillUrl),
            await this.background('stamp-notch', pinline),
        ];
    },
};

export default {
    group: 'frame',
    resolve: 'resolveStampNotch',
    mixin: StampNotchMixin
};
