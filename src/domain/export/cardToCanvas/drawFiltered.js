const PIXEL_LENGTH_PATTERN = /(-?\d*\.?\d+(?:e-?\d+)?)px/g;
const FILTER_FUNCTION_PATTERN = /[a-z-]+\((?:[^()]|\([^()]*\))*\)/g;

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
    return layer;
}

function getScale(ctx) {
    const { a, b } = ctx.getTransform();
    return Math.hypot(a, b);
}

function resolveFilters(filter, scale) {
    const scaled = filter.replace(
        PIXEL_LENGTH_PATTERN, (_, length) => `${length * scale}px`
    );
    return scaled.match(FILTER_FUNCTION_PATTERN) ?? [];
}

function applyFiltersInSeparatePasses(layer, filters) {
    let source = layer;
    let target = createLayer(layer);
    for (const filter of filters) {
        target.clearRect(0, 0, target.canvas.width, target.canvas.height);
        target.filter = filter;
        target.drawImage(source.canvas, 0, 0);
        [source, target] = [target, source];
    }
    return source;
}

export async function drawFiltered(ctx, style, paint) {
    const layer = createLayer(ctx);
    layer.save();
    layer.setTransform(ctx.getTransform());
    await paint(layer);
    layer.restore();
    const filtered = applyFiltersInSeparatePasses(
        layer, resolveFilters(style.filter, getScale(ctx))
    );
    ctx.save();
    ctx.resetTransform();
    ctx.drawImage(filtered.canvas, 0, 0);
    ctx.restore();
}
