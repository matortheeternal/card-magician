const EPSILON = 1e-3;
const CHANNELS = ['r', 'g', 'b'];
const GUIDE_PAIRS = [
    ['r', 'r'], ['r', 'g'], ['r', 'b'], ['g', 'g'], ['g', 'b'], ['b', 'b']
];

function integral(values, width, height) {
    const stride = width + 1;
    const sums = new Float64Array(stride * (height + 1));
    for (let y = 0; y < height; y++) {
        let row = 0;
        for (let x = 0; x < width; x++) {
            row += values[y * width + x];
            sums[(y + 1) * stride + x + 1] = sums[y * stride + x + 1] + row;
        }
    }
    return sums;
}

function boxMean(values, width, height, radius) {
    const sums = integral(values, width, height);
    const stride = width + 1;
    const means = new Float32Array(width * height);
    for (let y = 0; y < height; y++) {
        const top = Math.max(0, y - radius);
        const bottom = Math.min(height, y + radius + 1);
        for (let x = 0; x < width; x++) {
            const left = Math.max(0, x - radius);
            const right = Math.min(width, x + radius + 1);
            const total = sums[bottom * stride + right] - sums[top * stride + right]
                - sums[bottom * stride + left] + sums[top * stride + left];
            means[y * width + x] = total / ((bottom - top) * (right - left));
        }
    }
    return means;
}

function channel(colors, offset) {
    const values = new Float32Array(colors.length / 3);
    for (let i = 0; i < values.length; i++) values[i] = colors[i * 3 + offset] / 255;
    return values;
}

function product(a, b) {
    return a.map((value, i) => value * b[i]);
}

function solveCoefficients(i, means, variances, covariances) {
    const [rr, rg, rb, gg, gb, bb] = variances.map(values => values[i]);
    const a = [rr + EPSILON, rg, rb, rg, gg + EPSILON, gb, rb, gb, bb + EPSILON];
    const det = a[0] * (a[4] * a[8] - a[5] * a[7]) - a[1] * (a[3] * a[8] - a[5] * a[6])
        + a[2] * (a[3] * a[7] - a[4] * a[6]);
    const [cr, cg, cb] = covariances.map(values => values[i]);
    const inv = [
        a[4] * a[8] - a[5] * a[7], a[2] * a[7] - a[1] * a[8], a[1] * a[5] - a[2] * a[4],
        a[5] * a[6] - a[3] * a[8], a[0] * a[8] - a[2] * a[6], a[2] * a[3] - a[0] * a[5],
        a[3] * a[7] - a[4] * a[6], a[1] * a[6] - a[0] * a[7], a[0] * a[4] - a[1] * a[3]
    ];
    const ar = (inv[0] * cr + inv[1] * cg + inv[2] * cb) / det;
    const ag = (inv[3] * cr + inv[4] * cg + inv[5] * cb) / det;
    const ab = (inv[6] * cr + inv[7] * cg + inv[8] * cb) / det;
    const b = means.p[i] - ar * means.r[i] - ag * means.g[i] - ab * means.b[i];
    return [ar, ag, ab, b];
}

export function guidedFilter(colors, input, width, height, radius) {
    const mean = values => boxMean(values, width, height, radius);
    const covariance = (x, y, meanX, meanY) => {
        return mean(product(x, y)).map((value, i) => value - meanX[i] * meanY[i]);
    };
    const guide = Object.fromEntries(CHANNELS.map((name, offset) => {
        return [name, channel(colors, offset)];
    }));
    const means = { p: mean(input) };
    for (const name of CHANNELS) means[name] = mean(guide[name]);
    const variances = GUIDE_PAIRS.map(([x, y]) => {
        return covariance(guide[x], guide[y], means[x], means[y]);
    });
    const covariances = CHANNELS.map(name => {
        return covariance(guide[name], input, means[name], means.p);
    });
    const coefficients = [0, 1, 2, 3].map(() => new Float32Array(width * height));
    for (let i = 0; i < width * height; i++) {
        const solved = solveCoefficients(i, means, variances, covariances);
        solved.forEach((value, k) => { coefficients[k][i] = value; });
    }
    const [meanR, meanG, meanB, meanOffset] = coefficients.map(mean);
    const output = new Float32Array(width * height);
    for (let i = 0; i < output.length; i++) {
        output[i] = meanR[i] * guide.r[i] + meanG[i] * guide.g[i]
            + meanB[i] * guide.b[i] + meanOffset[i];
    }
    return output;
}
