import CardFrame from '../../Frame/src/CardFrame.js';
import Frame from '../../Frame/src/mixins/Frame.js';
import NyxTrim from '../../Frame/src/mixins/NyxTrim.js';
import Border from '../../Frame/src/mixins/Border.js';
import Crowns from '../../Frame/src/mixins/Crowns.js';
import PT from '../../Frame/src/mixins/PT.js';
import StampBacking from '../../Frame/src/mixins/StampBacking.js';

const ART_HEIGHTS = { short: 365, normal: 290, tall: 231 };

export default class TokenFrame extends CardFrame.with(
    Frame,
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

    // --- LAYOUT ---
    get artDimensions() {
        return { width: 319, height: ART_HEIGHTS[this.frameHeight] };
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

    // --- STARS ---
    get nyxFolder() {
        return this.resolveTokenAssetPath('element/nyx');
    }

    get trimMaskUrl() {
        return this.resolveTokenAssetPath(`mask/trim/${this.frameHeight}.webp`);
    }

    nyxImage(card) {
        const options = { ext: this.frameExt };
        if (this.isWithoutColor || this.isArtifact)
            return this.resolveColorKey(this.nyxFolder, 'a', options);
        return this.resolveColored(this.nyxFolder, card, options);
    }

    async resolveNyxTrim(card) {
        if (!this.showNyxTrim) return null;
        const image = this.ctx.maskImage(this.nyxImage(card), this.trimMaskUrl);
        return this.background('nyx-trim', image);
    }

    // --- CROWNS ---
    async resolveCrown() {
        if (!this.showCrown) return null;
        const image = this.resolveTokenAssetPath('element/crown/base.webp');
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
