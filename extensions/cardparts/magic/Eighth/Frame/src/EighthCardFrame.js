import CardFrame from '../../../M15/Frame/src/CardFrame.js';
import Frame from '../../../M15/Frame/src/mixins/Frame.js';
import Border from '../../../M15/Frame/src/mixins/Border.js';
import PT from '../../../M15/Frame/src/mixins/PT.js';
import Levels from './mixins/Levels.js';
import FooterColor from './mixins/FooterColor.js';

const ART_SIZES = {
    standard: { width: 313, height: 229 },
};

export default class EighthCardFrame extends CardFrame.with(
    Frame,
    Border,
    PT,
    Levels,
    FooterColor,
) {
    resolveAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    get artSizes() {
        return ART_SIZES;
    }

    /* --- FRAME --- */
    get frameSubfolder() {
        return 'standard';
    }

    maskFrame(image) {
        return image;
    }

    get hybridBlendKey() {
        return `${super.hybridBlendKey}l`;
    }

    /* --- BORDER --- */
    get borderMaskFilename() {
        return 'standard.webp';
    }

    /* --- PT --- */
    get ptSubfolder() {
        return 'standard';
    }

    getPtPath(card) {
        return this.resolveColorKey(this.ptFolder, this.getPtKey(card), { ext: '.webp' });
    }
}
