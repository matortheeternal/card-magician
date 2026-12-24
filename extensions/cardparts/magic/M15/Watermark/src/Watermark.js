import spotlightColor from './spotlightColor.js';
import { parseWatermarkStyle } from './watermarkStyle.js';

export default class Watermark {
    constructor(card, ctx) {
        this.card = card;
        this.ctx = ctx;
        this.style = parseWatermarkStyle(card.resolved?.watermarkStyle);
    }

    resolveWatermarkColors() {
        if (this.style.color) return [this.style.color];
        const colors = this.card.colorIdentity?.colors || [];
        if (colors.length !== 2 || this.card.colorIdentity?.hasAnyColorSource?.())
            return [this.card.getCardColorKey?.() || 'c'];

        const firstColor = colors[0].char;
        const secondColor = colors[1].char;
        const frame = this.card.activeFrame?.();
        return frame?.getHybridOrder
            ? frame.getHybridOrder(this.card, firstColor, secondColor)
            : [firstColor, secondColor];
    }

    resolveSpotlightColor(color) {
        const land = Boolean(this.card.isLand?.() || this.card.colorIdentity?.isLand?.());
        const options = { land, style: this.style.style };
        return spotlightColor(color, options);
    }

    buildMaskedWatermark(imageUrl, color) {
        const spotlight = this.resolveSpotlightColor(color);
        return this.ctx.maskedColorBlend(imageUrl, imageUrl, spotlight);
    }

    buildWatermarkImage(watermark) {
        const watermarkImageUrl = watermark.imageUrl;
        const colors = this.resolveWatermarkColors();

        const imgA = this.buildMaskedWatermark(watermarkImageUrl, colors[0]);
        if (colors.length !== 2) return imgA;

        const imgB = this.buildMaskedWatermark(watermarkImageUrl, colors[1]);
        return this.ctx.linearBlend(imgA, imgB, 0.4, 0, 0.6, 0);
    }

    async render() {
        const watermark = this.card.resolvedWatermark;
        if (watermark.colored) return watermark.imageUrl;
        const image = this.buildWatermarkImage(watermark);
        return typeof image === 'string'
            ? image
            : await image.publish();
    }
}
