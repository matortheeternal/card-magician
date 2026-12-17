const PathTrimMixin = {
    get showPathTrim() {
        return this.card.pathStyle === 'standard';
    },

    get pathFolder() {
        return this.resolveAssetPath('element/path');
    },

    get pathBlendMaskFolder() {
        return this.resolveAssetPath('mask/nyx/standard');
    },

    async resolvePathTrim(card) {
        if (!this.showPathTrim) return null;
        const image = this.coloredBlend(this.pathFolder, card, {
            ext: '.webp',
            blendMaskFolder: this.pathBlendMaskFolder
        });
        const maskedImg = this.maskTrim(image);
        return this.background('path-trim', maskedImg);
    },
};

export default {
    group: 'frame',
    resolve: 'resolvePathTrim',
    mixin: PathTrimMixin
};
