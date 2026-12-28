import ResizeAxis from './ResizeAxis.js';

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

function dominantScale(first, second) {
    return Math.abs(second - 1) > Math.abs(first - 1) ? second : first;
}

export default class ResizeDrag {
    static matches(grip) {
        return !grip.isInside;
    }

    constructor(grip, cropStart, bounds) {
        this.horizontal = new ResizeAxis({
            offset: cropStart.xOffset,
            size: cropStart.width,
            direction: grip.x,
            limit: bounds.width
        });
        this.vertical = new ResizeAxis({
            offset: cropStart.yOffset,
            size: cropStart.height,
            direction: grip.y,
            limit: bounds.height
        });
    }

    apply(crop, dx, dy, { keepAspectRatio, sizeAroundCenter }) {
        const fractionX = this.horizontal.anchorFraction(sizeAroundCenter);
        const fractionY = this.vertical.anchorFraction(sizeAroundCenter);
        const deltas = { dx, dy, fractionX, fractionY, centered: sizeAroundCenter };
        const { scaleX, scaleY } = keepAspectRatio
            ? this.lockedScales(deltas)
            : this.freeScales(deltas);
        const horizontal = this.horizontal.placed(scaleX, fractionX);
        const vertical = this.vertical.placed(scaleY, fractionY);
        crop.xOffset = horizontal.offset;
        crop.width = horizontal.size;
        crop.yOffset = vertical.offset;
        crop.height = vertical.size;
    }

    freeScales({ dx, dy, fractionX, fractionY, centered }) {
        return {
            scaleX: this.freeScale(this.horizontal, dx, fractionX, centered),
            scaleY: this.freeScale(this.vertical, dy, fractionY, centered)
        };
    }

    freeScale(axis, delta, fraction, centered) {
        const requested = axis.requestedScale(delta, centered);
        return clamp(requested, axis.minScale, axis.maxScale(fraction));
    }

    lockedScales({ dx, dy, fractionX, fractionY, centered }) {
        const requested = dominantScale(
            this.horizontal.requestedScale(dx, centered),
            this.vertical.requestedScale(dy, centered)
        );
        const min = Math.max(this.horizontal.minScale, this.vertical.minScale);
        const max = Math.min(
            this.horizontal.maxScale(fractionX),
            this.vertical.maxScale(fractionY)
        );
        const scale = clamp(requested, min, max);
        return { scaleX: scale, scaleY: scale };
    }
}
