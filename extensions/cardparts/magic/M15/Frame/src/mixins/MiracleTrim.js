const MiracleTrimMixin = {
    get showMiracleTrim() {
        return this.card.miracleStyle !== 'disabled';
    },

    get miracleSubfolder() {
        return this.card.isSnow?.() ? 'snow' : 'standard';
    },

    get miracleFolder() {
        return this.resolveAssetPath(`element/miracle/${this.miracleSubfolder}`);
    },

    get miracleBlendMaskFolder() {
        return this.resolveAssetPath('mask/miracle');
    },

    get miracleMaskUrl() {
        if (this.showCrown && this.isClearTops)
            return this.resolveAssetPath('mask/miracle/top.webp');
        if (this.showCrown && this.isExpanded)
            return this.resolveAssetPath('mask/miracle/onlypoint.webp');
        if (this.showCrown)
            return this.resolveAssetPath('mask/miracle/pointcrown.webp');
        return null;
    },

    async resolveMiracleTrim(card) {
        if (!this.showMiracleTrim) return null;
        const image = this.isClearTops
            ? this.resolveAssetPath('element/miracle/standard/x.webp')
            : this.coloredBlend(this.miracleFolder, card, {
                ext: '.webp',
                blendMaskFolder: this.miracleBlendMaskFolder,
                hasClearVariant: true
            });
        const maskedImg = this.miracleMaskUrl
            ? this.ctx.maskImage(image, this.miracleMaskUrl)
            : image;
        return this.background('miracle-trim', maskedImg);
    },
};

export default {
    group: 'frame',
    resolve: 'resolveMiracleTrim',
    mixin: MiracleTrimMixin
};
