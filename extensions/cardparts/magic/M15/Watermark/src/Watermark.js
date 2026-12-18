import coloredAsset from '../../Color/src/coloredAsset.js';
import { NORMAL, parseWatermarkStyle } from './watermarkStyle.js';

export default class Watermark {
    constructor(card, ctx) {
        this.card = card;
        this.ctx = ctx;
        this.style = parseWatermarkStyle(card.resolved?.watermarkStyle);
    }

    resolveWatermarkColors() {
        if (this.style.color) return [this.style.color];
        const colors = this.card.colorIdentity?.colors || [];
        if (colors.length !== 2) return [this.card.getCardColorKey?.() || 'c'];

        const firstColor = colors[0].char;
        const secondColor = colors[1].char;
        const frame = this.card.activeFrame?.();
        return frame?.getHybridOrder
            ? frame.getHybridOrder(this.card, firstColor, secondColor)
            : [firstColor, secondColor];
    }

    // The spotlights of the card's watermark style: the normal ones, or their
    // dark or light versions.
    get spotlightFolder() {
        const { style } = this.style;
        return style === NORMAL ? 'spotlight' : `spotlight/${style}`;
    }

    resolveSpotlightImage(color) {
        const isLand = this.card.isLand?.() || this.card.colorIdentity?.isLand?.();
        const landSuffix = isLand ? 'l' : '';
        const folder = this.spotlightFolder;
        const pathFor = key => this.ctx.resolveAsset(`${folder}/${key}${landSuffix}.png`);
        return coloredAsset(this.ctx, color, pathFor);
    }

    buildMaskedWatermark(imageUrl, color) {
        const img = this.resolveSpotlightImage(color);
        return this.ctx.maskedBlend(imageUrl, img, imageUrl);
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
