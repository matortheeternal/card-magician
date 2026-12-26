import EighthCardFrame from '../../Frame/src/EighthCardFrame.js';

const ART_SIZES = {
    standard: { width: 315, height: 411 },
};

export default class TextlessFrame extends EighthCardFrame {
    static matches() {
        return true;
    }

    resolveTextlessAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    get artSizes() {
        return ART_SIZES;
    }

    /* --- FRAME --- */
    get frameId() {
        return 'textless';
    }

    get frameFolder() {
        return this.resolveTextlessAssetPath('frame');
    }

    get frameBlendMaskFolder() {
        return this.resolveTextlessAssetPath('mask');
    }

    resolveColored(folder, card, options) {
        return this.isWithoutColor && !this.isLand
            ? this.resolveColorKey(folder, 'a', options)
            : super.resolveColored(folder, card, options);
    }
}
