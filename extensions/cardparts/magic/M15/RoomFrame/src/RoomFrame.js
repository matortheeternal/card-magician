import CardFrame from '../../Frame/src/CardFrame.js';
import Frame from '../../Frame/src/mixins/Frame.js';
import Border from '../../Frame/src/mixins/Border.js';

const SEAM_BLEND = 0.058;

export default class RoomFrame extends CardFrame.with(Frame, Border) {
    static matches() {
        return true;
    }

    get artDimensions() {
        return { width: 448, height: 214 };
    }

    get footerOverBorder() {
        return true;
    }

    get borderMaskFilename() {
        return 'room.webp';
    }

    resolveAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    async resolveBorder(card) {
        const border = await super.resolveBorder(card);
        border.style.zIndex = 2;
        return border;
    }

    get frameFolder() {
        return this.resolveAssetPath('frame');
    }

    roomImage(subcard, blendCoords) {
        return this.forSubcard(subcard).resolveColored(this.frameFolder, subcard, {
            ext: '.webp', blendCoords
        });
    }

    async resolveFrame(card) {
        if (!card.bottom?.colorIdentity || !card.top?.colorIdentity) return null;
        const left = this.roomImage(card.bottom, [0.2, 0, 0.3, 0]);
        const right = this.roomImage(card.top, [0.7, 0, 0.8, 0]);
        const image = this.ctx.linearBlend(left, right, 0.5 - SEAM_BLEND, 0,
                                           0.5 + SEAM_BLEND, 0);
        return this.background('room', image, 1);
    }
}
