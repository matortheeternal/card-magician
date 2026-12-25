import EighthTokenFrame from './EighthTokenFrame.js';

const CLEAR_ART_SIZES = {
    short: { width: 340, height: 488 },
    normal: { width: 340, height: 488 },
};

export default class ClearTokenFrame extends EighthTokenFrame {
    static matches(card) {
        return card.frame === 'clear';
    }

    get artSizes() {
        return CLEAR_ART_SIZES;
    }

    get frameId() {
        return 'token-clear';
    }

    coloredBlend(folder) {
        return `${folder}/x.webp`;
    }

    getPtPath() {
        return `${this.ptFolder}/x.webp`;
    }

    get hasLightFooter() {
        return false;
    }
}
