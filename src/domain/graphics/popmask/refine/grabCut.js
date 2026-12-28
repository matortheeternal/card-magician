import GaussianMixture from './GaussianMixture.js';
import GridMaxFlow from './GridMaxFlow.js';

export const SURE_BACKGROUND = 0;
export const PROBABLE_BACKGROUND = 1;
export const PROBABLE_FOREGROUND = 2;
export const SURE_FOREGROUND = 3;

const SMOOTHNESS = 50;
const ITERATIONS = 4;
const FORWARD_DIRECTIONS = [0, 1, 2, 3];
const HARD_CONSTRAINT = 1e9;
const MIN_LIKELIHOOD = 1e-300;

function colorDistanceSquared(colors, a, b) {
    const dr = colors[a * 3] - colors[b * 3];
    const dg = colors[a * 3 + 1] - colors[b * 3 + 1];
    const db = colors[a * 3 + 2] - colors[b * 3 + 2];
    return dr * dr + dg * dg + db * db;
}

const DIRECTION_LENGTHS = FORWARD_DIRECTIONS.map(direction => {
    const [dx, dy] = GridMaxFlow.DIRECTIONS[direction];
    return Math.hypot(dx, dy);
});

function forEachNeighborPair(graph, count, visit) {
    for (let pair = 0; pair < count * FORWARD_DIRECTIONS.length; pair++) {
        const index = Math.floor(pair / FORWARD_DIRECTIONS.length);
        const direction = FORWARD_DIRECTIONS[pair % FORWARD_DIRECTIONS.length];
        const neighbor = graph.neighbor(index, direction);
        if (neighbor >= 0) visit(index, direction, neighbor);
    }
}

function contrastScale(colors, graph, count) {
    let total = 0;
    let pairs = 0;
    forEachNeighborPair(graph, count, (index, direction, neighbor) => {
        total += colorDistanceSquared(colors, index, neighbor);
        pairs++;
    });
    return total ? pairs / (2 * total) : 0;
}

function edgeWeights(colors, width, height) {
    const count = width * height;
    const probe = new GridMaxFlow(width, height);
    const beta = contrastScale(colors, probe, count);
    const weights = new Float32Array(count * FORWARD_DIRECTIONS.length);
    forEachNeighborPair(probe, count, (index, direction, neighbor) => {
        const contrast = colorDistanceSquared(colors, index, neighbor);
        const smoothness = SMOOTHNESS / DIRECTION_LENGTHS[direction];
        weights[index * 4 + direction] = smoothness * Math.exp(-beta * contrast);
    });
    return weights;
}

function indexesWhere(labels, isWanted) {
    const indexes = [];
    for (let index = 0; index < labels.length; index++)
        if (isWanted(labels[index])) indexes.push(index);
    return indexes;
}

function dataCost(model, colors, index) {
    const offset = index * 3;
    const [r, g, b] = [colors[offset], colors[offset + 1], colors[offset + 2]];
    const likelihood = model.likelihood(r, g, b);
    return -Math.log(Math.max(likelihood, MIN_LIKELIHOOD));
}

function terminalCosts(region, index, foreground, background) {
    const { trimap, colors, liftPenalty } = region;
    if (trimap[index] === SURE_BACKGROUND) return [0, HARD_CONSTRAINT];
    if (trimap[index] === SURE_FOREGROUND) return [HARD_CONSTRAINT, 0];
    const liftCost = dataCost(foreground, colors, index) + liftPenalty[index];
    return [dataCost(background, colors, index), liftCost];
}

function cut(region, weights, foreground, background) {
    const { width, height } = region;
    const graph = new GridMaxFlow(width, height);
    for (let index = 0; index < width * height; index++) {
        const [toSource, toSink] = terminalCosts(region, index, foreground, background);
        graph.setTerminals(index, toSource, toSink);
        for (const direction of FORWARD_DIRECTIONS)
            graph.setEdge(index, direction, weights[index * 4 + direction]);
    }
    graph.solve();
    const isForeground = new Uint8Array(width * height);
    for (let index = 0; index < isForeground.length; index++)
        isForeground[index] = graph.isSourceSide(index);
    return isForeground;
}

export function grabCut(region) {
    const { colors, width, height, trimap } = region;
    const weights = edgeWeights(colors, width, height);
    let isForeground = trimap.map(label => label >= PROBABLE_FOREGROUND);
    for (let iteration = 0; iteration < ITERATIONS; iteration++) {
        const foregroundIndexes = indexesWhere(isForeground, value => value);
        const backgroundIndexes = indexesWhere(isForeground, value => !value);
        if (!foregroundIndexes.length || !backgroundIndexes.length) return isForeground;
        const foreground = GaussianMixture.fit(colors, foregroundIndexes);
        const background = GaussianMixture.fit(colors, backgroundIndexes);
        isForeground = cut(region, weights, foreground, background);
    }
    return isForeground;
}
