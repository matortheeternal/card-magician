import AlphaCardFrame from './AlphaCardFrame.js';

const ART_SIZES = {
    standard: { width: 288, height: 231 },
};

export default class AlphaFrame extends AlphaCardFrame {
    static matches() {
        return true;
    }

    get artSizes() {
        return ART_SIZES;
    }

    get frameId() {
        return 'alpha';
    }

    get frameSubfolder() {
        return 'alpha';
    }

    get titleColor() {
        return 'rgb(182, 188, 188)';
    }

    get nameFontSizes() {
        return { matrix: 22.5, magicMedieval: 20.25, mplantin: 20 };
    }

    get typeFont() {
        return { family: 'MPlantin', size: 17.5 };
    }

    get printsCopyright() {
        return false;
    }
}
