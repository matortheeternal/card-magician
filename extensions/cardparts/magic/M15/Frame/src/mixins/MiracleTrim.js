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

    async resolveMiracleTrim(card) {
        if (!this.showMiracleTrim) return null;
        const image = this.coloredBlend(this.miracleFolder, card, {
            ext: '.webp',
            blendMaskFolder: this.miracleBlendMaskFolder,
            hasClearVariant: true
        });
        return this.background('miracle-trim', image);
    },
};

export default {
    group: 'frame',
    resolve: 'resolveMiracleTrim',
    mixin: MiracleTrimMixin
};
