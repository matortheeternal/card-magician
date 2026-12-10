import { encodeCanvas } from '../../../shared/canvasEncoding.js';
import { newCanvas } from '../../../shared/imageUtils.js';

const HALF_ASPECT_RATIO = 404 / 280;
const CENTER_ART_FRACTION = 50 / 454;

function drawRegion(ctx, bitmap, left, width, height) {
    const scale = Math.max(width / bitmap.width, height / bitmap.height);
    const drawWidth = bitmap.width * scale;
    const drawHeight = bitmap.height * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, 0, width, height);
    ctx.clip();
    ctx.drawImage(bitmap, left + (width - drawWidth) / 2, (height - drawHeight) / 2,
                  drawWidth, drawHeight);
    ctx.restore();
}

async function loadBitmaps(images) {
    return Promise.all(images.map(image => image && createImageBitmap(image)));
}

export default async function composeSplitArt(leftImage, rightImage, {
    halfAspectRatio = HALF_ASPECT_RATIO, centerImage
} = {}) {
    const bitmaps = await loadBitmaps([leftImage, rightImage, centerImage]);
    const aspectRatios = [halfAspectRatio, halfAspectRatio,
                          halfAspectRatio * 2 * CENTER_ART_FRACTION];
    const heights = bitmaps.map((bitmap, index) =>
        bitmap ? Math.max(bitmap.height, bitmap.width / aspectRatios[index]) : 0);
    const height = Math.round(Math.max(...heights));
    const halfWidth = Math.round(height * halfAspectRatio);
    const { canvas, ctx } = newCanvas(halfWidth * 2, height);
    const [left, right, center] = bitmaps;
    const centerWidth = Math.max(1, Math.round(canvas.width * CENTER_ART_FRACTION));
    const centerLeft = (canvas.width - centerWidth) / 2;
    try {
        if (left) drawRegion(ctx, left, 0, halfWidth, height);
        if (right) drawRegion(ctx, right, halfWidth, halfWidth, height);
        if (center) drawRegion(ctx, center, centerLeft, centerWidth, height);
        return await encodeCanvas(canvas, 'image/png');
    } finally {
        bitmaps.forEach(bitmap => bitmap?.close());
    }
}
