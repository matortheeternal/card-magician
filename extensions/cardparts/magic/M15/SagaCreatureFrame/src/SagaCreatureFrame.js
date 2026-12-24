import CardFrame from '../../Frame/src/CardFrame.js';
import Frame from '../../Frame/src/mixins/Frame.js';
import Border from '../../Frame/src/mixins/Border.js';
import PT from '../../Frame/src/mixins/PT.js';
import StampBacking from '../../Frame/src/mixins/StampBacking.js';

export default class SagaCreatureFrame extends CardFrame.with(
    Frame,
    Border,
    PT,
    StampBacking,
) {
    static matches() {
        return true;
    }

    get artDimensions() {
        return { width: 157, height: 283 };
    }

    resolveSagaAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    // --- FRAME ---
    get frameId() {
        return 'saga-creature';
    }

    get frameExt() {
        return '.webp';
    }

    get frameHasLandTemplates() {
        return false;
    }

    get useHybridBlend() {
        return false;
    }

    get frameMaskFolder() {
        return this.resolveSagaAssetPath('mask/frame');
    }

    get frameMaskFilename() {
        return 'standard.webp';
    }

    get frameBlendMaskFolder() {
        return this.resolveSagaAssetPath('mask/saga');
    }

    get frameSubfolder() {
        if (this.card.ubStyle === 'standard')
            return 'beyond';
        return 'standard';
    }

    get frameFolder() {
        return this.resolveSagaAssetPath(`frame/${this.frameSubfolder}`);
    }

    // --- STAMP ---
    get stampBackingFolder() {
        const path = `element/stamp/${this.stampBackingSubfolder}/${this.frameSubfolder}`;
        return this.resolveSagaAssetPath(path);
    }

    get stampBackingHasLandTemplates() {
        return false;
    }
}
