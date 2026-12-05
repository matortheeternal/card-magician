import { bleedRegions } from './bleedRegions.js';

export default class BleedStrategy {
    static id = '';

    static get label() {
        return '';
    }

    apply(trim, bleed) {
        if (!bleed) return trim;
        const canvas = document.createElement('canvas');
        canvas.width = trim.width + bleed * 2;
        canvas.height = trim.height + bleed * 2;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(trim, bleed, bleed);
        for (const region of bleedRegions)
            this.paintRegion(ctx, trim, bleed, region);
        return canvas;
    }

    paintRegion(ctx, trim, bleed, region) {
        const thickness = this.sourceThickness(bleed);
        const x = region.x.span(trim.width, bleed, Math.min(thickness, trim.width));
        const y = region.y.span(trim.height, bleed, Math.min(thickness, trim.height));
        ctx.save();
        ctx.translate(x.origin, y.origin);
        ctx.scale(x.direction, y.direction);
        ctx.drawImage(
            trim,
            x.source, y.source, x.sourceSize, y.sourceSize,
            0, 0, x.targetSize, y.targetSize
        );
        ctx.restore();
    }
}
