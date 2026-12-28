import { distanceToNearest } from './distanceTransform.js';
import { connectedRegions } from './connectedRegions.js';
import { guidedFilter } from './guidedFilter.js';
import {
    grabCut, PROBABLE_BACKGROUND, PROBABLE_FOREGROUND, SURE_BACKGROUND, SURE_FOREGROUND
} from './grabCut.js';

const LIFTED = 128;
const OPAQUE = 255;
const SEARCH_FRACTION = 0.35;
const MIN_SEARCH = 12;
const MAX_SEARCH = 60;
const CORE_DEPTH_FRACTION = 0.6;
const EDGE_RADIUS = 3;
const GROWTH_PENALTY = 4;

function trimapLabel(insideDistance, outsideDistance, coreDepth) {
    if (outsideDistance > MAX_SEARCH) return SURE_BACKGROUND;
    if (outsideDistance > 0) return PROBABLE_BACKGROUND;
    if (insideDistance >= coreDepth) return SURE_FOREGROUND;
    return PROBABLE_FOREGROUND;
}

function forEachInBox(box, imageWidth, visit) {
    const width = box.right - box.left + 1;
    const height = box.bottom - box.top + 1;
    for (let i = 0; i < width * height; i++) {
        const x = i % width;
        const y = (i - x) / width;
        visit(i, (box.top + y) * imageWidth + box.left + x);
    }
}

class PaintedField {
    constructor(alpha, width, height) {
        const isPainted = index => alpha[index] >= LIFTED;
        this.width = width;
        this.isPainted = isPainted;
        this.outside = distanceToNearest(isPainted, width, height);
        this.inside = distanceToNearest(index => !isPainted(index), width, height);
        const isNearPaint = index => this.outside[index] <= MAX_SEARCH;
        const { labels, regions } = connectedRegions(isNearPaint, width, height);
        this.labels = labels;
        this.regions = regions;
    }

    paintStatistics(region) {
        let count = 0;
        let depth = 0;
        forEachInBox(region, this.width, (_, index) => {
            if (this.labels[index] !== region.label || !this.isPainted(index)) return;
            count++;
            depth = Math.max(depth, this.inside[index]);
        });
        const reach = Math.sqrt(count) * SEARCH_FRACTION;
        return {
            reach: Math.min(MAX_SEARCH, Math.max(MIN_SEARCH, reach)),
            coreDepth: Math.max(1, depth * CORE_DEPTH_FRACTION)
        };
    }

    label(region, index, coreDepth) {
        if (this.labels[index] !== region.label) return SURE_BACKGROUND;
        return trimapLabel(this.inside[index], this.outside[index], coreDepth);
    }
}

function regionProblem(field, pixels, region) {
    const width = region.right - region.left + 1;
    const height = region.bottom - region.top + 1;
    const { reach, coreDepth } = field.paintStatistics(region);
    const colors = new Float32Array(width * height * 3);
    const trimap = new Uint8Array(width * height);
    const liftPenalty = new Float32Array(width * height);
    forEachInBox(region, field.width, (i, index) => {
        colors.set(pixels.subarray(index * 4, index * 4 + 3), i * 3);
        trimap[i] = field.label(region, index, coreDepth);
        liftPenalty[i] = GROWTH_PENALTY * (field.outside[index] / reach) ** 2;
    });
    return { colors, width, height, trimap, liftPenalty };
}

function solveRegion(problem) {
    const { colors, width, height } = problem;
    const hard = Float32Array.from(grabCut(problem));
    return guidedFilter(colors, hard, width, height, EDGE_RADIUS);
}

function toAlpha(value) {
    return Math.round(Math.min(1, Math.max(0, value)) * OPAQUE);
}

export function refinePopmask(pixels, alpha, width, height) {
    const field = new PaintedField(alpha, width, height);
    const refined = new Uint8ClampedArray(alpha.length);
    for (const region of field.regions) {
        const soft = solveRegion(regionProblem(field, pixels, region));
        forEachInBox(region, width, (i, index) => {
            refined[index] = Math.max(refined[index], toAlpha(soft[i]));
        });
    }
    return refined;
}
