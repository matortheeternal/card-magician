import { loadImage } from '../../../shared/imageUtils.js';

function drawingScale(ctx) {
    const { a, b } = ctx.getTransform();
    return Math.hypot(a, b);
}

function separateUrlPerSize(url, sizeKey) {
    if (url.includes('#')) return url;
    return `${url}#${encodeURIComponent(sizeKey)}`;
}

export function loadLayerImage(ctx, layer, originRect) {
    const { width, height } = originRect;
    const sizeKey = `${width}x${height} ${layer.size} ${drawingScale(ctx)}`;
    return loadImage(separateUrlPerSize(layer.url, sizeKey));
}
