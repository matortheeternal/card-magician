import spotlightColor from './spotlightColor.js';
import { hasLandColors, watermarkColors } from './watermarkColors.js';
import { parseWatermarkStyle } from './watermarkStyle.js';

export default class Watermark {
    constructor(card, ctx) {
        this.card = card;
        this.ctx = ctx;
        this.style = parseWatermarkStyle(card.resolved?.watermarkStyle);
    }

    resolveWatermarkColors() {
        if (this.style.color) return [this.style.color];
        return watermarkColors(this.card);
    }

    resolveSpotlightColor(color) {
        const options = { land: hasLandColors(this.card), style: this.style.style };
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
