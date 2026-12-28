import FeatherStroke from './FeatherStroke.js';

const WIDTH = 60;
const HEIGHT = 20;
const EDGE = WIDTH / 2;

function halfLifted() {
    const alpha = new Uint8ClampedArray(WIDTH * HEIGHT);
    for (let y = 0; y < HEIGHT; y++) alpha.fill(255, y * WIDTH, y * WIDTH + EDGE);
    return alpha;
}

function strokeAcrossEdge() {
    const alpha = halfLifted();
    return new FeatherStroke({ alpha, width: WIDTH, height: HEIGHT, size: 16 });
}

function softPixels(alpha, row) {
    return alpha.subarray(row * WIDTH, (row + 1) * WIDTH)
        .filter(value => value > 0 && value < 255).length;
}

describe('FeatherStroke', () => {
    it('softens the edge under the brush', () => {
        const stroke = strokeAcrossEdge();
        stroke.paint({ x: EDGE, y: 10 }, { x: EDGE, y: 10 });
        expect(softPixels(stroke.result, 10)).toBeGreaterThan(0);
    });

    it('leaves the edge away from the brush hard', () => {
        const stroke = strokeAcrossEdge();
        stroke.paint({ x: EDGE, y: 18 }, { x: EDGE, y: 18 });
        expect(softPixels(stroke.result, 2)).toBe(0);
    });

    it('does not feather further when painting the same area again', () => {
        const stroke = strokeAcrossEdge();
        stroke.paint({ x: EDGE, y: 4 }, { x: EDGE, y: 16 });
        const once = Uint8ClampedArray.from(stroke.result);
        stroke.paint({ x: EDGE, y: 16 }, { x: EDGE, y: 4 });
        stroke.paint({ x: EDGE, y: 4 }, { x: EDGE, y: 16 });
        expect(stroke.result).toEqual(once);
    });

    it('returns the changed area clamped to the image', () => {
        const rect = strokeAcrossEdge().paint({ x: 2, y: 2 }, { x: 2, y: 2 });
        expect(rect).toEqual({ x: 0, y: 0, width: 10, height: 10 });
    });
});
