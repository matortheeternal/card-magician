const MiracleTrimMixin = {
    get showMiracleTrim() {
        const { miracleStyle = 'disabled' } = this.card;
        return miracleStyle !== 'disabled';
    },

    get miracleSubfolder() {
        return this.card.isBackDFC?.() ? 'back' : 'standard';
    },

    get miracleFolder() {
        return this.resolveAssetPath(`element/miracle/${this.miracleSubfolder}`);
    },

    get miracleMasks() {
        return this.hasRing ? [this.resolveAssetPath('mask/miracle/ring.webp')] : [];
    },

    async resolveMiracleTrim(card) {
        if (!this.showMiracleTrim) return null;
        const image = this.coloredBlend(this.miracleFolder, card, {
            ext: '.webp',
            blendMaskFolder: this.resolveAssetPath('mask/miracle'),
            hasLandTemplates: this.frameHasLandTemplates,
        });
        return this.background('miracle-trim', this.applyMasks(image, this.miracleMasks));
    },
};

export default {
    group: 'frame',
    resolve: 'resolveMiracleTrim',
    mixin: MiracleTrimMixin
};
