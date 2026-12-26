import EighthCardFrame from '../../Frame/src/EighthCardFrame.js';

export default class EighthLandFrame extends EighthCardFrame {
    resolveLandAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    /* --- FRAME --- */
    get frameId() {
        return this.landStyle;
    }

    get frameFolder() {
        return this.resolveLandAssetPath(`frame/${this.landStyle}`);
    }

    get frameBlendMaskFolder() {
        return this.resolveLandAssetPath(`mask/${this.landStyle}`);
    }

    get frameHasLandTemplates() {
        return false;
    }

    get hybridBlendKey() {
        return this.card.hybridBlendStyle === 'gold' ? 'm' : 'c';
    }

    get multicolorBlendMaskUrl() {
        return this.hybridBlendMaskUrl;
    }

    get artifactBlendMaskUrl() {
        return this.hybridBlendMaskUrl;
    }

    get hasLightFooter() {
        return true;
    }
}
