import M20TokenFrame from './M20TokenFrame.js';

export default class ClearM20TokenFrame extends M20TokenFrame {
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
