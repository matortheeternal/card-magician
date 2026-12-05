import opaqueBounds from './opaqueBounds.js';
import { cropToHeight, loadImageElement, silhouette } from './stampCanvas.js';

function balancePadding(canvas) {
    const { y, height } = opaqueBounds(canvas);
    return cropToHeight(canvas, y + height + y);
}

export default class StampMask {
    constructor({ id, name, backing = null }) {
        this.id = id;
        this.name = name;
        this.backing = backing;
    }

    async render(imageUrl, resolveAssetUrl) {
        const image = await loadImageElement(imageUrl);
        const holo = balancePadding(await this.renderHolo(image, resolveAssetUrl));
        return {
            holo: holo.toDataURL(),
            flat: silhouette(holo).toDataURL()
        };
    }

    async renderHolo() {
        throw new Error(`${this.constructor.name} must implement renderHolo()`);
    }
}
