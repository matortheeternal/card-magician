import StampMask from './StampMask.js';
import {
    STAMP_SIZE, drawCover, loadImageElement, newStampCanvas
} from './stampCanvas.js';

export default class ShapeMask extends StampMask {
    constructor({ shapePath, ...definition }) {
        super(definition);
        this.shapePath = shapePath;
    }

    async renderHolo(image, resolveAssetUrl) {
        const shape = await loadImageElement(resolveAssetUrl(this.shapePath));
        const canvas = drawCover(newStampCanvas(), image);
        const ctx = canvas.getContext('2d');
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(shape, 0, 0, STAMP_SIZE, STAMP_SIZE);
        return canvas;
    }
}
