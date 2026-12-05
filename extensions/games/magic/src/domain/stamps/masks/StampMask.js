import { loadImageElement, silhouette } from './stampCanvas.js';

export default class StampMask {
    constructor({ id, name, backing = null }) {
        this.id = id;
        this.name = name;
        this.backing = backing;
    }

    async render(imageUrl, resolveAssetUrl) {
        const image = await loadImageElement(imageUrl);
        const holo = await this.renderHolo(image, resolveAssetUrl);
        return {
            holo: holo.toDataURL(),
            flat: silhouette(holo).toDataURL()
        };
    }

    async renderHolo() {
        throw new Error(`${this.constructor.name} must implement renderHolo()`);
    }
}
