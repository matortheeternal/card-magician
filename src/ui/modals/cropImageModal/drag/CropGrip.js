const EDGE_TOLERANCE = 8;
const CURSORS = {
    '-1,-1': 'nwse-resize',
    '1,1': 'nwse-resize',
    '1,-1': 'nesw-resize',
    '-1,1': 'nesw-resize',
    '0,-1': 'ns-resize',
    '0,1': 'ns-resize',
    '-1,0': 'ew-resize',
    '1,0': 'ew-resize',
    '0,0': 'move'
};

function axisGrip(position, start, size) {
    if (position < start - EDGE_TOLERANCE) return null;
    if (position > start + size + EDGE_TOLERANCE) return null;
    const reach = Math.min(EDGE_TOLERANCE, size / 4);
    if (position <= start + reach) return -1;
    if (position >= start + size - reach) return 1;
    return 0;
}

export default class CropGrip {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }

    static at(point, crop) {
        const x = axisGrip(point.x, crop.xOffset, crop.width);
        const y = axisGrip(point.y, crop.yOffset, crop.height);
        if (x === null || y === null) return null;
        return new this(x, y);
    }

    get isInside() {
        return this.x === 0 && this.y === 0;
    }

    get cursor() {
        return CURSORS[`${this.x},${this.y}`];
    }
}
