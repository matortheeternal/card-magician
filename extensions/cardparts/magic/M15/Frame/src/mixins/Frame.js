import isNotched from '../isNotched.js';

const FrameMixin = {
    get frameMaskFolder() {
        return this.resolveAssetPath('mask/frame');
    },

    get frameSubfolder() {
        if (isNotched(this.card))
            return 'notched';
        if (this.card.isBackDFC?.())
            return 'back';
        if (this.card.hasFaceSymbol?.() || this.card.isFrontDFC?.())
            return 'front';
        return 'standard';
    },

    get hasNotchedFrame() {
        return this.frameFolder === this.resolveAssetPath('frame/notched');
    },

    get frameFolder() {
        return this.resolveAssetPath(`frame/${this.frameSubfolder}`);
    },

    get frameMaskFilename() {
        return this.artSizeSettings.mask;
    },

    get frameHasLandTemplates() {
        return true;
    },

    get frameBlendMaskFolder() {
        const variant = this.hasNotchedFrame ? 'notched' : 'standard';
        return this.resolveAssetPath(`mask/${variant}`);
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
        return this.artSize;
    },

    async resolveFrame(card) {
        const image = this.coloredBlend(this.frameFolder, card, {
            ext: this.frameExt,
            blendMaskFolder: this.frameBlendMaskFolder,
            hasLandTemplates: this.frameHasLandTemplates,
            hasClearVariant: true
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
