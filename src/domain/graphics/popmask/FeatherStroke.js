import FeatheredTiles from './FeatheredTiles.js';

const FEATHER_PER_DIAMETER = 1 / 8;
const SOLID_FRACTION = 0.5;

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

function distanceToSegment(point, from, to) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const lengthSquared = dx * dx + dy * dy;
    const dot = (point.x - from.x) * dx + (point.y - from.y) * dy;
    const t = lengthSquared ? clamp(dot / lengthSquared, 0, 1) : 0;
    return Math.hypot(point.x - from.x - t * dx, point.y - from.y - t * dy);
}

function smoothstep(value) {
    return value * value * (3 - 2 * value);
}

export function featherRadius(size) {
    return Math.max(1, Math.round(size * FEATHER_PER_DIAMETER));
}

export default class FeatherStroke {
    constructor({ alpha, width, height, size }) {
        this.width = width;
        this.height = height;
        this.radius = size / 2;
        this.original = alpha;
        const radius = featherRadius(size);
        this.feathered = new FeatheredTiles({ alpha, width, height, radius });
        this.coverage = new Float32Array(alpha.length);
        this.result = Uint8ClampedArray.from(alpha);
    }

    weightAt(distance) {
        const solid = this.radius * SOLID_FRACTION;
        const fade = (this.radius - distance) / (this.radius - solid);
        return smoothstep(clamp(fade, 0, 1));
    }

    bounds(from, to) {
        const { radius } = this;
        const left = Math.floor(Math.max(0, Math.min(from.x, to.x) - radius));
        const top = Math.floor(Math.max(0, Math.min(from.y, to.y) - radius));
        const right = Math.ceil(Math.min(this.width, Math.max(from.x, to.x) + radius));
        const bottom = Math.ceil(Math.min(this.height, Math.max(from.y, to.y) + radius));
        const width = Math.max(0, right - left);
        return { x: left, y: top, width, height: Math.max(0, bottom - top) };
    }

    paint(from, to) {
        const rect = this.bounds(from, to);
        this.feathered.prepare(rect);
        const area = rect.width * rect.height;
        for (let offset = 0; offset < area; offset++) {
            const x = rect.x + offset % rect.width;
            const y = rect.y + Math.floor(offset / rect.width);
            const distance = distanceToSegment({ x: x + 0.5, y: y + 0.5 }, from, to);
            this.cover(y * this.width + x, this.weightAt(distance));
        }
        return rect;
    }

    cover(index, weight) {
        if (weight <= this.coverage[index]) return;
        this.coverage[index] = weight;
        const original = this.original[index];
        const target = this.feathered.values[index];
        this.result[index] = original + (target - original) * weight;
    }
}
