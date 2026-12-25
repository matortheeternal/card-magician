import AlphaCardFrame from './AlphaCardFrame.js';

const ART_SIZES = {
    standard: { width: 297, height: 238 },
};

export default class FourthEditionFrame extends AlphaCardFrame {
    static matches(card) {
        return card.frame === 'fourthEdition';
    }

    get artSizes() {
        return ART_SIZES;
    }

    get frameId() {
        return 'fourth-edition';
    }

    get frameSubfolder() {
        return 'fourth';
    }

    get titleColor() {
        return 'rgb(238, 238, 235)';
    }

    get nameFontSizes() {
        return { matrix: 22.5, magicMedieval: 20.75, mplantin: 20 };
    }

    get typeFont() {
        return { family: 'MPlantin', size: 17.5 };
    }

    get printsCopyright() {
        return true;
    }
}
