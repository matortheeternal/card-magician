import StandardFrame from './StandardFrame.js';

const FULL_ART_SIZES = {
    standard: { width: 313, height: 410 },
};

export default class FullArtFrame extends StandardFrame {
    get artSizes() {
        return FULL_ART_SIZES;
    }

    get hasRing() {
        return false;
    }

    get maskFolder() {
        return this.resolveAssetPath(`mask/${this.frameId}`);
    }

    async drawLayers(id, image, layers) {
        return Promise.all(layers.map(async ({ name, mask, position }) => {
            const masked = this.ctx.maskImage(image, `${this.maskFolder}/${mask}.webp`);
            const layerId = [id, name].filter(Boolean).join('-');
            const background = await this.background(layerId, masked);
            if (position) background.style.backgroundPosition = position;
            return background;
        }));
    }

    async resolveFrame(card) {
        const image = this.coloredBlend(this.frameFolder, card, {
            ext: this.frameExt,
            blendMaskFolder: this.frameBlendMaskFolder,
            hasLandTemplates: this.frameHasLandTemplates,
        });
        return [
            await this.background(`${this.frameId}-boxes`, this.boxesImage),
            ...await this.drawLayers(this.frameId, image, this.frameLayers),
        ];
    }

    async resolveNyxTrim(card) {
        if (!this.showNyxTrim) return null;
        return this.drawLayers('nyx-trim', this.nyxImage(card), this.nyxLayers);
    }
}
