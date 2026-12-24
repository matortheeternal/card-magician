import CardFrame from '../../Frame/src/CardFrame.js';
import Frame from '../../Frame/src/mixins/Frame.js';
import Border from '../../Frame/src/mixins/Border.js';
import PT from '../../Frame/src/mixins/PT.js';
import LeftPage from './mixins/LeftPage.js';
import StampBacking from '../../Frame/src/mixins/StampBacking.js';
import ART_SIZES from '../../Frame/src/artSizes.js';

const SPOTLIGHT_ART_SIZES = { standard: ART_SIZES.standard };

export default class AdventureSpotlightFrame extends CardFrame.with(
    Frame,
    Border,
    PT,
    LeftPage,
    StampBacking,
) {
    static matches(card) {
        return card.frame === 'spotlight';
    }

    resolveAdventureAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    get artSizes() {
        return SPOTLIGHT_ART_SIZES;
    }

    get useHybridBlend() {
        return false;
    }

    /* --- FRAME --- */
    get frameHasLandTemplates() {
        return false;
    }

    get frameExt() {
        return '.webp';
    }

    get frameFolder() {
        return this.resolveAdventureAssetPath('frame/spotlight');
    }

    maskFrame(imageUrl) {
        return imageUrl;
    }

    get frameId() {
        return 'spotlight';
    }

    /* --- BORDER --- */
    get borderMaskFilename() {
        return 'base.webp';
    }

    /* --- PT --- */
    get ptFolder() {
        return this.resolveAdventureAssetPath('pt');
    }

    /* --- LEFT PAGE --- */
    get leftPageUrl() {
        return this.resolveAdventureAssetPath('page/spotlight');
    }

    /* --- STAMP --- */
    get stampBackingFolder() {
        const path = `element/stamp/${this.stampBackingSubfolder}`;
        return this.resolveAdventureAssetPath(path);
    }

    get stampBackingHasLandTemplates() {
        return false;
    }
}
