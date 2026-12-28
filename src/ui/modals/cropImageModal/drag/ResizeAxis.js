export default class ResizeAxis {
    constructor({ offset, size, direction, limit }) {
        this.offset = offset;
        this.size = size;
        this.direction = direction;
        this.limit = limit;
    }

    get minScale() {
        return 1 / this.size;
    }

    anchorFraction(centered) {
        return centered ? 0.5 : (1 - this.direction) / 2;
    }

    requestedScale(delta, centered) {
        const growth = this.direction * delta * (centered ? 2 : 1);
        return (this.size + growth) / this.size;
    }

    maxScale(fraction) {
        const anchor = this.offset + fraction * this.size;
        const before = fraction > 0 ? anchor / fraction : Infinity;
        const after = fraction < 1 ? (this.limit - anchor) / (1 - fraction) : Infinity;
        return Math.min(before, after) / this.size;
    }

    placed(scale, fraction) {
        const size = this.size * scale;
        const anchor = this.offset + fraction * this.size;
        return { offset: anchor - fraction * size, size };
    }
}
