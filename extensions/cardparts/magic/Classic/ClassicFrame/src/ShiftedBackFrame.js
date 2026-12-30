import ShiftedFrame from './ShiftedFrame.js';
import ShiftedBackPanels from './ShiftedBackPanels.js';

const M15_ASSETS = new URL('../../../M15/Frame/assets/', import.meta.url).pathname;
const PT_FOLDER = `${M15_ASSETS}element/pt/back`;

export default class ShiftedBackFrame extends ShiftedFrame {
    static matches(card) {
        return super.matches(card) && Boolean(card.isBackDFC?.());
    }

    /* --- FRAME --- */
    get panels() {
        return new ShiftedBackPanels(this.card, this.ctx);
    }

    coloredBlend(folder, card, options) {
        return this.ctx.maskedBlend(
            super.coloredBlend(folder, card, options),
            this.panels.resolveImage(card),
            this.panels.trimMaskUrl
        );
    }

    /* --- PT --- */
    get ptFolder() {
        return PT_FOLDER;
    }

    getPtPath(card) {
        return this.resolveColorKey(this.ptFolder, this.getPtKey(card), {
            ext: '.png',
            hasLandTemplates: false
        });
    }
}
