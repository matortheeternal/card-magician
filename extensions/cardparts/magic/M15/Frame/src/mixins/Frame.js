const FrameMixin = {
    get frameExt() {
        return '.jpg';
    },

    get frameMaskFolder() {
        return this.resolveAssetPath('mask/frame');
    },

    get frameSubfolder() {
        if (this.card.isFrontDFC?.() && this.card.isTransform?.())
            return 'notched';
        if (this.card.isBackDFC?.())
            return 'back';
        if (this.card.hasFaceSymbol?.() || this.card.isFrontDFC?.())
            return 'front';
        return 'standard';
    },

    get frameFolder() {
        return this.resolveAssetPath(`frame/${this.frameSubfolder}`);
    },

    get frameMaskFilename() {
        // TODO: make this a separate option and use autodetect?
        if (this.card.isStation?.() && this.card.artSize === 'borderless')
            return 'spacecraft.png';
        if (this.card.artSize === 'borderless' || this.card.artSize === 'frameless')
            return 'borderless.png';
        return 'standard.png';
    },

    get frameHasLandTemplates() {
        return true;
    },

    get frameBlendMaskFolder() {
        return this.resolveAssetPath('mask/standard');
    },

    get frameMaskUrl() {
        return `${this.frameMaskFolder}/${this.frameMaskFilename}`;
    },

    maskFrame(image) {
        return this.ctx.maskImage(image, this.frameMaskUrl);
    },

    get frameCutMasks() {
        return [];
    },

    get frameId() {
        if (this.card.artSize === 'borderless') return 'borderless';
        if (this.card.artSize === 'frameless') return 'frameless';
        return 'standard';
    },

    async resolveFrame(card) {
        const image = this.coloredBlend(this.frameFolder, card, {
            ext: this.frameExt,
            blendMaskFolder: this.frameBlendMaskFolder,
            hasLandTemplates: this.frameHasLandTemplates
        });
        const maskedImg = this.applyMasks(this.maskFrame(image), this.frameCutMasks);
        return this.background(this.frameId, maskedImg);
    },
};

export default {
    group: 'frame',
    resolve: 'resolveFrame',
    mixin: FrameMixin
};
