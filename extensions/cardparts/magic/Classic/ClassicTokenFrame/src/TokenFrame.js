import GradientCardFrame from '../../ClassicFrame/src/GradientCardFrame.js';
import Frame from '../../../M15/Frame/src/mixins/Frame.js';
import Border from '../../../M15/Frame/src/mixins/Border.js';
import FooterColor from '../../ClassicFrame/src/mixins/FooterColor.js';
import TitleColor from '../../ClassicFrame/src/mixins/TitleColor.js';

const ART_SIZES = {
    standard: { width: 288, height: 268 },
};

export default class TokenFrame extends GradientCardFrame.with(
    Frame,
    Border,
    FooterColor,
    TitleColor,
) {
    static matches() {
        return true;
    }

    get artSizes() {
        return ART_SIZES;
    }

    resolveAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    /* --- FRAME --- */
    get frameExt() {
        return '.webp';
    }

    get frameSubfolder() {
        return 'token';
    }

    get frameMaskFilename() {
        return 'token.webp';
    }

    get frameHasLandTemplates() {
        return false;
    }

    get frameBlendMaskFolder() {
        return this.resolveAssetPath('mask/token');
    }

    get frameId() {
        return 'token';
    }

    /* --- BORDER --- */
    get borderMaskFilename() {
        return 'token.webp';
    }

    /* --- TYPOGRAPHY --- */
    get defaultNameFont() {
        return 'mplantin';
    }

    get nameFontSizes() {
        return { matrix: 22.5, magicMedieval: 21.5, mplantin: 22.5 };
    }

    get typeFont() {
        return { family: 'MPlantin', size: 17.1 };
    }
}
