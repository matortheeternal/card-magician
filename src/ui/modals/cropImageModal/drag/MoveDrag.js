function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

export default class MoveDrag {
    static matches(grip) {
        return grip.isInside;
    }

    constructor(grip, cropStart, bounds) {
        this.cropStart = cropStart;
        this.bounds = bounds;
    }

    apply(crop, dx, dy) {
        const { xOffset, yOffset, width, height } = this.cropStart;
        crop.xOffset = clamp(xOffset + dx, 0, this.bounds.width - width);
        crop.yOffset = clamp(yOffset + dy, 0, this.bounds.height - height);
    }
}
