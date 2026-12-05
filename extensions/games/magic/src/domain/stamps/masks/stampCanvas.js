import loadDataUrl from '../../symbols/art/loadDataUrl.js';

export const STAMP_SIZE = 172;
const FLAT_COLOR = '#5f6060';

export function newStampCanvas() {
    const canvas = document.createElement('canvas');
    canvas.width = STAMP_SIZE;
    canvas.height = STAMP_SIZE;
    return canvas;
}

export async function loadImageElement(url) {
    const image = new Image();
    image.src = await loadDataUrl(url);
    await image.decode();
    return image;
}

function drawScaled(canvas, image, scale) {
    const width = image.width * scale;
    const height = image.height * scale;
    const x = (STAMP_SIZE - width) / 2;
    const y = (STAMP_SIZE - height) / 2;
    canvas.getContext('2d').drawImage(image, x, y, width, height);
    return canvas;
}

export function drawCover(canvas, image) {
    const scale = STAMP_SIZE / Math.min(image.width, image.height);
    return drawScaled(canvas, image, scale);
}

export function drawContain(canvas, image) {
    const scale = STAMP_SIZE / Math.max(image.width, image.height);
    return drawScaled(canvas, image, scale);
}

export function silhouette(source) {
    const canvas = newStampCanvas();
    const ctx = canvas.getContext('2d');
    ctx.drawImage(source, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = FLAT_COLOR;
    ctx.fillRect(0, 0, STAMP_SIZE, STAMP_SIZE);
    return canvas;
}
