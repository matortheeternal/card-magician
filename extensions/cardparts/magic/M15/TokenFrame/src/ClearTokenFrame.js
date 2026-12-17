import TokenFrame from './TokenFrame.js';

export default class ClearTokenFrame extends TokenFrame {
    static matches(card) {
        return card.frame === 'clear';
    }

    coloredBlend(folder, card, options = {}) {
        if (options.hasClearVariant) return `${folder}/x.webp`;
        return super.coloredBlend(folder, card, options);
    }

    get artDimensions() {
        return { width: 343, height: 471 };
    }

    /* --- FRAME --- */
    get frameId() {
        return 'token-clear';
    }
}
