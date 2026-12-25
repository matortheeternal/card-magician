import EighthCardFrame from './EighthCardFrame.js';

const CLEAR_ART_SIZES = {
    standard: { width: 340, height: 488 },
};

export default class ClearFrame extends EighthCardFrame {
    static matches(card) {
        return card.frame === 'clear';
    }

    get artSizes() {
        return CLEAR_ART_SIZES;
    }

    /* --- FRAME --- */
    get frameId() {
        return 'clear';
    }

    coloredBlend(folder) {
        return `${folder}/x.webp`;
    }

    /* --- PT --- */
    getPtPath() {
        return `${this.ptFolder}/x.webp`;
    }

    /* --- LEVELS --- */
    getLevelKey() {
        return 'c';
    }

    /* --- FOOTER --- */
    get hasLightFooter() {
        return true;
    }
}
