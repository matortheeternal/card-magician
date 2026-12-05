import StampMask from './StampMask.js';
import opaqueBounds from './opaqueBounds.js';
import {
    STAMP_SIZE, drawCover, loadImageElement, newStampCanvas
} from './stampCanvas.js';

export default class ShapeMask extends StampMask {
    #shape = null;

    constructor({ shapePath, ...definition }) {
        super(definition);
        this.shapePath = shapePath;
    }

    loadShape(resolveAssetUrl) {
        return this.#shape ??= this.readShape(resolveAssetUrl);
    }

    async readShape(resolveAssetUrl) {
        const image = await loadImageElement(resolveAssetUrl(this.shapePath));
        return { image, area: opaqueBounds(image) };
    }

    async renderHolo(image, resolveAssetUrl) {
        const shape = await this.loadShape(resolveAssetUrl);
        const canvas = drawCover(newStampCanvas(), image, shape.area);
        const ctx = canvas.getContext('2d');
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(shape.image, 0, 0, STAMP_SIZE, STAMP_SIZE);
        return canvas;
    }
}
