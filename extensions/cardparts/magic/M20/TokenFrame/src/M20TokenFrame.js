import CardFrame from '../../../M15/Frame/src/CardFrame.js';
import Frame from '../../../M15/Frame/src/mixins/Frame.js';
import TrimMasks from '../../../M15/Frame/src/mixins/TrimMasks.js';
import VehicleTrim from '../../../M15/Frame/src/mixins/VehicleTrim.js';
import SnowTrim from '../../../M15/Frame/src/mixins/SnowTrim.js';
import NyxTrim from '../../../M15/Frame/src/mixins/NyxTrim.js';
import Border from '../../../M15/Frame/src/mixins/Border.js';
import Crowns from '../../../M15/Frame/src/mixins/Crowns.js';
import PT from '../../../M15/Frame/src/mixins/PT.js';
import StampBacking from '../../../M15/Frame/src/mixins/StampBacking.js';

export default class M20TokenFrame extends CardFrame.with(
    Frame,
    TrimMasks,
    VehicleTrim,
    SnowTrim,
    NyxTrim,
    Border,
    Crowns,
    PT,
    StampBacking,
) {
    static matches() {
        return true;
    }

    resolveTokenAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    // --- HYBRID ---
    getHybridOrder(card, c1, c2) {
        // replce white hybrid frame with colorless
        return super.getHybridOrder(
            card,
            c1 === 'w' ? 'c' : c1,
            c2 === 'w' ? 'c' : c2
        );
    }

    // --- LAYOUT ---
    get artDimensions() {
        return { width: 343, height: 471 };
    }

    get frameHeight() {
        if (this.card.hasNoText?.())
            return 'short';
        if (this.card.isTall?.())
            return 'tall';
        return 'normal';
    }

    // --- FRAME RESOLUTION ---
    get frameExt() {
        return '.webp';
    }

    get frameFolder() {
        return this.resolveTokenAssetPath(`frame/${this.frameHeight}`);
    }

    get frameMaskFilename() {
        return `${this.frameHeight}.webp`;
    }

    get frameHasLandTemplates() {
        return false;
    }

    get frameBlendMaskFolder() {
        return this.resolveTokenAssetPath(`mask/${this.frameHeight}`);
    }

    get frameId() {
        return 'token';
    }

    // --- TRIM MASKS ---
    get trimMaskUrl() {
        return this.resolveTokenAssetPath('mask/nyx.webp');
    }

    get nyxSubfolder() {
        return 'star';
    }

    get frameMaskFolder() {
        return this.resolveTokenAssetPath('mask/frame');
    }

    // --- CROWNS ---
    get crownFolder() {
        return this.resolveAssetPath('element/crown/borderless');
    }

    // --- STAMP ---
    get stampBackingFolder() {
        const path = `element/stamp/${this.stampBackingSubfolder}/${this.frameHeight}`;
        return this.resolveTokenAssetPath(path);
    }

    get stampBackingHasLandTemplates() {
        return false;
    }

    // TODO: snowbox, snowtype
}
