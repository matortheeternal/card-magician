import EighthCardFrame from '../../Frame/src/EighthCardFrame.js';

const TOKEN_ART_SIZES = {
    short: { width: 320, height: 374 },
    normal: { width: 320, height: 288 },
};

export default class EighthTokenFrame extends EighthCardFrame {
    resolveTokenAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    get artSizes() {
        return TOKEN_ART_SIZES;
    }

    get frameHeight() {
        return this.card.hasNoText?.() ? 'short' : 'normal';
    }

    get artSizeKey() {
        return this.frameHeight;
    }

    get frameId() {
        return 'token';
    }

    get frameFolder() {
        return this.resolveTokenAssetPath(`frame/${this.frameHeight}`);
    }

    get frameBlendMaskFolder() {
        return this.resolveTokenAssetPath(`mask/${this.frameHeight}`);
    }

    get frameHasLandTemplates() {
        return false;
    }

    get hybridBlendKey() {
        return 'c';
    }

    getPtKey(card) {
        if (card.colorIdentity.isHybrid()) return 'c';
        if (this.isWithoutColor && !this.isLand) return 'c';
        return super.getPtKey(card);
    }
}
