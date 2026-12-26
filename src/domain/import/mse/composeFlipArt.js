import { encodeCanvas } from '../../../shared/canvasEncoding.js';
import { newCanvas } from '../../../shared/imageUtils.js';
import { drawRegion, loadBitmaps } from './artRegions.js';

const HALF_WIDTH_FRACTION = 165 / 311;
const OVERLAP_FRACTION = 2 - 1 / HALF_WIDTH_FRACTION;

function fadeRightEdge(ctx, width, height) {
    const fadeStart = width * (1 - OVERLAP_FRACTION);
    const gradient = ctx.createLinearGradient(fadeStart, 0, width, 0);
    gradient.addColorStop(0, 'rgb(0 0 0 / 1)');
    gradient.addColorStop(1, 'rgb(0 0 0 / 0)');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
}

function drawFlipped(ctx, bitmap, width, height) {
    const half = newCanvas(width, height);
    drawRegion(half.ctx, bitmap, 0, width, height);
    fadeRightEdge(half.ctx, width, height);
    ctx.save();
    ctx.translate(ctx.canvas.width, height);
    ctx.rotate(Math.PI);
    ctx.drawImage(half.canvas, 0, 0);
    ctx.restore();
}

export default async function composeFlipArt(topImage, bottomImage, aspectRatio) {
    const bitmaps = await loadBitmaps([topImage, bottomImage]);
    const halfAspectRatio = aspectRatio * HALF_WIDTH_FRACTION;
    const heights = bitmaps.filter(Boolean)
        .map(bitmap => Math.max(bitmap.height, bitmap.width / halfAspectRatio));
    const height = Math.round(Math.max(...heights));
    const { canvas, ctx } = newCanvas(Math.round(height * aspectRatio), height);
    const halfWidth = Math.round(canvas.width * HALF_WIDTH_FRACTION);
    const [top, bottom] = bitmaps;
    try {
        if (top) drawRegion(ctx, top, 0, halfWidth, height);
        if (bottom) drawFlipped(ctx, bottom, halfWidth, height);
        return await encodeCanvas(canvas, 'image/png');
    } finally {
        bitmaps.forEach(bitmap => bitmap?.close());
    }
}
