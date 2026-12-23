const MAX_COLOR_DISTANCE = Math.sqrt(3 * 255 * 255);

function colorDistance(data, a, b) {
    const red = data[a] - data[b];
    const green = data[a + 1] - data[b + 1];
    const blue = data[a + 2] - data[b + 2];
    return Math.sqrt(red * red + green * green + blue * blue);
}

function similarityTest(pixels, start, tolerance) {
    const threshold = tolerance * MAX_COLOR_DISTANCE;
    const startOffset = (start.y * pixels.width + start.x) * 4;
    return index => colorDistance(pixels.data, index * 4, startOffset) <= threshold;
}

function isInside(pixels, point) {
    return point.x >= 0 && point.y >= 0
        && point.x < pixels.width && point.y < pixels.height;
}

function neighbors(index, width, height) {
    const x = index % width;
    const result = [];
    if (x > 0) result.push(index - 1);
    if (x < width - 1) result.push(index + 1);
    if (index >= width) result.push(index - width);
    if (index < width * (height - 1)) result.push(index + width);
    return result;
}

function spreadFrom(index, pixels, selection, isSimilar) {
    const spread = [];
    for (const next of neighbors(index, pixels.width, pixels.height)) {
        if (selection[next] || !isSimilar(next)) continue;
        selection[next] = 1;
        spread.push(next);
    }
    return spread;
}

export function selectContiguous(pixels, start, tolerance) {
    const selection = new Uint8Array(pixels.width * pixels.height);
    if (!isInside(pixels, start)) return selection;
    const isSimilar = similarityTest(pixels, start, tolerance);
    const pending = [start.y * pixels.width + start.x];
    selection[pending[0]] = 1;
    while (pending.length)
        pending.push(...spreadFrom(pending.pop(), pixels, selection, isSimilar));
    return selection;
}

export function selectByColor(pixels, start, tolerance) {
    const selection = new Uint8Array(pixels.width * pixels.height);
    if (!isInside(pixels, start)) return selection;
    const isSimilar = similarityTest(pixels, start, tolerance);
    for (let index = 0; index < selection.length; index++)
        selection[index] = isSimilar(index) ? 1 : 0;
    return selection;
}
