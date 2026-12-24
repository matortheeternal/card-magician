import RoomFrame from './RoomFrame.js';
import Frame from '../../Frame/src/mixins/Frame.js';
import Border from '../../Frame/src/mixins/Border.js';

const STAMP_SHAPES = new Set(['round', 'triangle']);
const LEFT_BLEND = [0.2436, 0, 0.3358, 0];
const RIGHT_BLEND = [0.7044, 0, 0.7966, 0];

export default class RoomBorderlessDarkFrame extends RoomFrame {
    static matches(card) {
        return card.frame === 'borderlessDark';
    }

    get mixins() {
        return [Border, Frame];
    }

    get artDimensions() {
        return { width: 485, height: 375 };
    }

    resolveBorderlessPath(path) {
        return new URL(`../assets/borderless/${path}`, import.meta.url).pathname;
    }

    /* --- BORDER --- */
    get stampShape() {
        const shape = this.card.resolvedStamp?.backing;
        return STAMP_SHAPES.has(shape) ? shape : 'standard';
    }

    get borderMaskUrl() {
        return this.resolveBorderlessPath(`mask/border/${this.stampShape}.webp`);
    }

    async resolveBorder(card) {
        const border = await super.resolveBorder(card);
        border.style.zIndex = 1;
        return border;
    }

    /* --- FRAME --- */
    get frameFolder() {
        return this.resolveBorderlessPath('frame');
    }

    roomImage(subcard, blendCoords) {
        return this.forSubcard(subcard).coloredBlend(this.frameFolder, subcard, {
            ext: '.webp',
            blendMaskFolder: this.resolveBorderlessPath('mask'),
            blendCoords
        });
    }

    async resolveFrame(card) {
        if (!card.bottom?.colorIdentity || !card.top?.colorIdentity) return null;
        const left = this.roomImage(card.bottom, LEFT_BLEND);
        const right = this.roomImage(card.top, RIGHT_BLEND);
        const halves = this.resolveBorderlessPath('mask/halves.webp');
        const image = this.ctx.maskedBlend(left, right, halves);
        return this.background('borderlessDark', image, 2);
    }
}
