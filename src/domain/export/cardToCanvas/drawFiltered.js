const PIXEL_LENGTH_PATTERN = /(-?\d*\.?\d+(?:e-?\d+)?)px/g;

export function hasFilter(style) {
    return Boolean(style.filter) && style.filter !== 'none';
}

function createLayer(ctx) {
    const canvas = document.createElement('canvas');
    canvas.width = ctx.canvas.width;
    canvas.height = ctx.canvas.height;
    const layer = canvas.getContext('2d');
    layer.imageSmoothingEnabled = ctx.imageSmoothingEnabled;
    layer.imageSmoothingQuality = ctx.imageSmoothingQuality;
    layer.setTransform(ctx.getTransform());
    return layer;
}

function getScale(ctx) {
    const { a, b } = ctx.getTransform();
    return Math.hypot(a, b);
}

function scaleFilter(filter, scale) {
    return filter.replace(PIXEL_LENGTH_PATTERN, (_, length) => `${length * scale}px`);
}

export async function drawFiltered(ctx, style, paint) {
    const layer = createLayer(ctx);
    await paint(layer);
    ctx.save();
    ctx.filter = scaleFilter(style.filter, getScale(ctx));
    ctx.resetTransform();
    ctx.drawImage(layer.canvas, 0, 0);
    ctx.restore();
}
