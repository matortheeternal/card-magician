import loadDataUrl from '../../symbols/art/loadDataUrl.js';

export const STAMP_SIZE = 172;
const FLAT_COLOR = '#5f6060';

export function newStampCanvas(height = STAMP_SIZE) {
    const canvas = document.createElement('canvas');
    canvas.width = STAMP_SIZE;
    canvas.height = height;
    return canvas;
}

export async function loadImageElement(url) {
    const image = new Image();
    image.src = await loadDataUrl(url);
    await image.decode();
    return image;
}

function drawScaled(canvas, image, scale, x, y) {
    const width = image.width * scale;
    const height = image.height * scale;
    canvas.getContext('2d').drawImage(image, x, y, width, height);
    return canvas;
}

export function drawCover(canvas, image, area) {
    const scale = Math.max(area.width / image.width, area.height / image.height);
    const x = area.x + (area.width - image.width * scale) / 2;
    const y = area.y + (area.height - image.height * scale) / 2;
    return drawScaled(canvas, image, scale, x, y);
}

export function drawContainTop(canvas, image, area) {
    const scale = Math.min(area.width / image.width, area.height / image.height);
    const x = area.x + (area.width - image.width * scale) / 2;
    return drawScaled(canvas, image, scale, x, area.y);
}

export function cropToHeight(source, height) {
    const canvas = newStampCanvas(height);
    canvas.getContext('2d').drawImage(source, 0, 0);
    return canvas;
}

export function silhouette(source) {
    const canvas = cropToHeight(source, source.height);
    const ctx = canvas.getContext('2d');
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = FLAT_COLOR;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return canvas;
}
