import CardFrame from '../../Frame/src/CardFrame.js';
import Frame from '../../Frame/src/mixins/Frame.js';
import Border from '../../Frame/src/mixins/Border.js';
import Crowns from '../../Frame/src/mixins/Crowns.js';
import PT from '../../Frame/src/mixins/PT.js';
import StampBacking from '../../Frame/src/mixins/StampBacking.js';

const ART_HEIGHTS = { short: 363, normal: 290, tall: 229 };

export default class TokenFrame extends CardFrame.with(
    Frame,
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

    // --- LAYOUT ---
    get artDimensions() {
        return { width: 316, height: ART_HEIGHTS[this.frameHeight] };
    }

    get frameHeight() {
        if (this.card.hasNoText?.())
            return 'short';
        if (this.card.isTall?.())
            return 'tall';
        return 'normal';
    }

    // --- FRAME RESOLUTION ---
    get frameMaskFolder() {
        return this.resolveTokenAssetPath('mask/frame');
    }

    get frameFolder() {
        return this.resolveTokenAssetPath(`frame/${this.frameHeight}`);
    }

    get frameExt() {
        return '.webp';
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
    get trimMaskFilename() {
        return `${this.frameHeight}.webp`;
    }

    get trimMaskUrl() {
        const trimMaskPath = `mask/${this.trimMaskFolder}/${this.trimMaskFilename}`;
        return this.resolveTokenAssetPath(trimMaskPath);
    }

    // --- CROWNS ---
    async resolveCrown() {
        if (!this.showCrown) return null;
        const image = this.resolveTokenAssetPath(`element/crown/base.png`);
        return this.background('crown', image);
    }

    // --- STAMP ---
    get stampBackingFolder() {
        const path = `element/stamp/${this.stampBackingSubfolder}/${this.frameHeight}`;
        return this.resolveTokenAssetPath(path);
    }

    get stampBackingHasLandTemplates() {
        return false;
    }
}
