const FAR = 1e20;

function transformLine(values, length, output, positions, boundaries) {
    let rightmost = 0;
    positions[0] = 0;
    boundaries[0] = -FAR;
    boundaries[1] = FAR;
    for (let q = 1; q < length; q++) {
        let s = intersection(values, positions[rightmost], q);
        while (s <= boundaries[rightmost]) {
            rightmost--;
            s = intersection(values, positions[rightmost], q);
        }
        rightmost++;
        positions[rightmost] = q;
        boundaries[rightmost] = s;
        boundaries[rightmost + 1] = FAR;
    }
    let current = 0;
    for (let q = 0; q < length; q++) {
        while (boundaries[current + 1] < q) current++;
        const offset = q - positions[current];
        output[q] = offset * offset + values[positions[current]];
    }
}

function intersection(values, p, q) {
    return ((values[q] + q * q) - (values[p] + p * p)) / (2 * q - 2 * p);
}

function transformAxis(grid, { count, length, lineStride, step }) {
    const values = new Float64Array(length);
    const output = new Float64Array(length);
    const positions = new Int32Array(length);
    const boundaries = new Float64Array(length + 1);
    for (let line = 0; line < count; line++) {
        const start = line * lineStride;
        for (let i = 0; i < length; i++) values[i] = grid[start + i * step];
        transformLine(values, length, output, positions, boundaries);
        for (let i = 0; i < length; i++) grid[start + i * step] = output[i];
    }
}

export function distanceToNearest(isTarget, width, height) {
    const grid = new Float64Array(width * height);
    for (let i = 0; i < grid.length; i++) grid[i] = isTarget(i) ? 0 : FAR;
    transformAxis(grid, { count: height, length: width, lineStride: width, step: 1 });
    transformAxis(grid, { count: width, length: height, lineStride: 1, step: width });
    const distances = new Float32Array(grid.length);
    for (let i = 0; i < grid.length; i++) distances[i] = Math.sqrt(grid[i]);
    return distances;
}
