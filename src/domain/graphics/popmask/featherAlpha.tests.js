import { featherAlpha } from './featherAlpha.js';

const WIDTH = 40;
const HEIGHT = 20;

function halfLifted() {
    const alpha = new Uint8ClampedArray(WIDTH * HEIGHT);
    for (let y = 0; y < HEIGHT; y++)
        alpha.fill(255, y * WIDTH, y * WIDTH + WIDTH / 2);
    return alpha;
}

describe('featherAlpha', () => {
    it('softens a hard edge into a gradient', () => {
        const feathered = featherAlpha(halfLifted(), WIDTH, HEIGHT, 4);
        const row = Array.from(feathered.subarray(10 * WIDTH, 11 * WIDTH));
        expect(row[0]).toBe(255);
        expect(row[WIDTH - 1]).toBe(0);
        expect(row[WIDTH / 2 - 1]).toBeGreaterThan(127);
        expect(row[WIDTH / 2 - 1]).toBeLessThan(255);
        expect(row[WIDTH / 2]).toBeGreaterThan(0);
        expect(row[WIDTH / 2]).toBeLessThan(128);
        for (let x = 1; x < WIDTH; x++) expect(row[x]).toBeLessThanOrEqual(row[x - 1]);
    });

    it('feathers wider with a larger radius', () => {
        const softEdge = radius => featherAlpha(halfLifted(), WIDTH, HEIGHT, radius)
            .subarray(0, WIDTH)
            .filter(value => value > 0 && value < 255).length;
        expect(softEdge(8)).toBeGreaterThan(softEdge(2));
    });

    it('keeps a mask that reaches the image border opaque there', () => {
        const feathered = featherAlpha(halfLifted(), WIDTH, HEIGHT, 4);
        expect(feathered[0]).toBe(255);
        expect(feathered[(HEIGHT - 1) * WIDTH]).toBe(255);
    });

    it('leaves an empty mask empty', () => {
        const empty = new Uint8ClampedArray(WIDTH * HEIGHT);
        const feathered = featherAlpha(empty, WIDTH, HEIGHT, 8);
        expect(feathered.every(value => value === 0)).toBeTrue();
    });
});
