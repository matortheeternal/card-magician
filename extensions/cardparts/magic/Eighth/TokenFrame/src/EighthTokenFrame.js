import EighthCardFrame from '../../Frame/src/EighthCardFrame.js';

const ART_HEIGHTS = { short: 369, normal: 284 };

export default class EighthTokenFrame extends EighthCardFrame {
    resolveTokenAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    get artDimensions() {
        return { width: 318, height: ART_HEIGHTS[this.frameHeight] };
    }

    get frameHeight() {
        return this.card.hasNoText?.() ? 'short' : 'normal';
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
        return this.card.hybridBlendStyle === 'gold' ? 'm' : 'c';
    }

    getPtKey(card) {
        if (card.colorIdentity.isHybrid()) return 'c';
        if (this.isWithoutColor && !this.isLand) return 'c';
        return super.getPtKey(card);
    }
}
