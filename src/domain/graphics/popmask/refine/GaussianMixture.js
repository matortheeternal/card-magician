const COMPONENT_COUNT = 5;
const KMEANS_ROUNDS = 6;
const MAX_KMEANS_SAMPLES = 20000;
const COVARIANCE_FLOOR = 1;
const NORMALIZATION = Math.pow(2 * Math.PI, -1.5);

function luminance(colors, index) {
    const offset = index * 3;
    return colors[offset] * 0.3 + colors[offset + 1] * 0.59 + colors[offset + 2] * 0.11;
}

function quantileCenters(colors, indexes, count) {
    const byLuminance = (a, b) => luminance(colors, a) - luminance(colors, b);
    const sorted = [...indexes].sort(byLuminance);
    return Array.from({ length: count }, (_, k) => {
        const index = sorted[Math.floor((k + 0.5) * sorted.length / count)];
        return [colors[index * 3], colors[index * 3 + 1], colors[index * 3 + 2]];
    });
}

function nearestCenter(centers, r, g, b) {
    let best = 0;
    let bestDistance = Infinity;
    for (let k = 0; k < centers.length; k++) {
        const center = centers[k];
        const dr = r - center[0];
        const dg = g - center[1];
        const db = b - center[2];
        const distance = dr * dr + dg * dg + db * db;
        if (distance >= bestDistance) continue;
        best = k;
        bestDistance = distance;
    }
    return best;
}

function strided(indexes, limit) {
    if (indexes.length <= limit) return indexes;
    const step = indexes.length / limit;
    return Array.from({ length: limit }, (_, i) => indexes[Math.floor(i * step)]);
}

function kMeansCenters(colors, indexes, count) {
    const samples = strided(indexes, MAX_KMEANS_SAMPLES);
    const centers = quantileCenters(colors, samples, count);
    for (let round = 0; round < KMEANS_ROUNDS; round++) {
        const sums = centers.map(() => [0, 0, 0, 0]);
        for (const index of samples) {
            const r = colors[index * 3];
            const g = colors[index * 3 + 1];
            const b = colors[index * 3 + 2];
            const sum = sums[nearestCenter(centers, r, g, b)];
            sum[0] += r;
            sum[1] += g;
            sum[2] += b;
            sum[3]++;
        }
        sums.forEach((sum, k) => {
            if (sum[3]) centers[k] = [sum[0] / sum[3], sum[1] / sum[3], sum[2] / sum[3]];
        });
    }
    return centers;
}

function emptyStatistics() {
    return { count: 0, sum: [0, 0, 0], products: new Float64Array(9) };
}

function accumulate(statistics, r, g, b) {
    const color = [r, g, b];
    statistics.count++;
    for (let i = 0; i < 3; i++) {
        statistics.sum[i] += color[i];
        for (let j = 0; j < 3; j++) statistics.products[i * 3 + j] += color[i] * color[j];
    }
}

function invert3(m) {
    const det = m[0] * (m[4] * m[8] - m[5] * m[7])
        - m[1] * (m[3] * m[8] - m[5] * m[6])
        + m[2] * (m[3] * m[7] - m[4] * m[6]);
    const inverse = [
        m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4],
        m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5],
        m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]
    ].map(value => value / det);
    return { det, inverse };
}

function componentFrom(statistics, total) {
    const { count, sum, products } = statistics;
    const mean = sum.map(value => value / count);
    const covariance = Array.from({ length: 9 }, (_, cell) => {
        const i = Math.floor(cell / 3);
        const j = cell % 3;
        const floor = i === j ? COVARIANCE_FLOOR : 0;
        return products[cell] / count - mean[i] * mean[j] + floor;
    });
    const { det, inverse } = invert3(covariance);
    const weight = count / total;
    return { mean, inverse, scale: weight * NORMALIZATION / Math.sqrt(det) };
}

export default class GaussianMixture {
    constructor(components) {
        this.components = components;
    }

    static fit(colors, indexes) {
        const count = Math.min(COMPONENT_COUNT, indexes.length);
        const centers = kMeansCenters(colors, indexes, count);
        const statistics = centers.map(emptyStatistics);
        for (const index of indexes) {
            const r = colors[index * 3];
            const g = colors[index * 3 + 1];
            const b = colors[index * 3 + 2];
            accumulate(statistics[nearestCenter(centers, r, g, b)], r, g, b);
        }
        const used = statistics.filter(component => component.count > 0);
        return new this(used.map(component => componentFrom(component, indexes.length)));
    }

    likelihood(r, g, b) {
        let total = 0;
        for (const { mean, inverse, scale } of this.components) {
            const dr = r - mean[0];
            const dg = g - mean[1];
            const db = b - mean[2];
            const distance = dr * (inverse[0] * dr + inverse[1] * dg + inverse[2] * db)
                + dg * (inverse[3] * dr + inverse[4] * dg + inverse[5] * db)
                + db * (inverse[6] * dr + inverse[7] * dg + inverse[8] * db);
            total += scale * Math.exp(-0.5 * distance);
        }
        return total;
    }
}
