const StampNotchMixin = {
    get stampNotchShape() {
        return this.card.resolvedStamp?.backing;
    },

    get stampNotchSubfolder() {
        const shape = this.stampNotchShape;
        return this.card.frame === 'planeshifted' ? `${shape}/shifted` : shape;
    },

    resolveStampNotchAssetPath(path) {
        return this.resolveAssetPath(path);
    },

    get stampNotchFolder() {
        const path = `element/stamp notch/${this.stampNotchSubfolder}`;
        return this.resolveStampNotchAssetPath(path);
    },

    get stampNotchMaskUrl() {
        const path = `mask/stamp notch/${this.stampNotchSubfolder}.webp`;
        return this.resolveStampNotchAssetPath(path);
    },

    get stampNotchFill() {
        return this.ctx.maskImage(`${this.stampNotchFolder}/fill.png`, this.frameMaskUrl);
    },

    get frameCutMasks() {
        return this.stampNotchShape ? [this.stampNotchMaskUrl] : [];
    },

    async resolveStampNotch(card) {
        if (!this.stampNotchShape) return null;
        const pinline = this.coloredBlend(this.stampNotchFolder, card, {
            ext: '.png',
            blendMaskFolder: this.frameBlendMaskFolder,
            hasLandTemplates: this.frameHasLandTemplates,
            hasClearVariant: true
        });
        return [
            await this.background('stamp-notch-fill', this.stampNotchFill),
            await this.background('stamp-notch', pinline),
        ];
    },
};

export default {
    group: 'frame',
    resolve: 'resolveStampNotch',
    mixin: StampNotchMixin
};
