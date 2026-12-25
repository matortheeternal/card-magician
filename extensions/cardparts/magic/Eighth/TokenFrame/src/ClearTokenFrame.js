import EighthTokenFrame from './EighthTokenFrame.js';

export default class ClearTokenFrame extends EighthTokenFrame {
    static matches(card) {
        return card.frame === 'clear';
    }

    get artDimensions() {
        return { width: 340, height: 488 };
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
