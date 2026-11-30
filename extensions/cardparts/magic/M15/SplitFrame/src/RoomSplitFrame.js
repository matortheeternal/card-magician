import SplitFrame from './SplitFrame.js';

const SEAM_BLEND = 0.058;

export default class RoomSplitFrame extends SplitFrame {
    static matches(card) {
        return card.isRoom();
    }

    get cardClasses() {
        return ['room'];
    }

    get artDimensions() {
        return { width: 448, height: 214 };
    }

    get borderMaskFilename() {
        return 'room.png';
    }

    async resolveBorder(card) {
        const border = await super.resolveBorder(card);
        border.style.zIndex = 2;
        return border;
    }

    get frameFolder() {
        return this.resolveSplitAssetPath('frame/room-overlay');
    }

    roomImage(subcard, blendCoords) {
        return this.forSubcard(subcard).resolveColored(this.frameFolder, subcard, {
            ext: this.frameExt, blendCoords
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

    resolveTopFrame() {
        return null;
    }

    resolveBottomFrame() {
        return null;
    }

    resolveHalfTexture() {
        return null;
    }
}
