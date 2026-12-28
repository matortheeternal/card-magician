import FeatheredTiles from './FeatheredTiles.js';
import { featherAlpha } from './featherAlpha.js';

const WIDTH = 150;
const HEIGHT = 130;
const RADIUS = 6;

function disc() {
    const alpha = new Uint8ClampedArray(WIDTH * HEIGHT);
    for (let index = 0; index < alpha.length; index++) {
        const x = index % WIDTH - 70;
        const y = Math.floor(index / WIDTH) - 40;
        alpha[index] = x * x + y * y < 45 * 45 ? 255 : 0;
    }
    return alpha;
}

function largestDifference(a, b, indices) {
    return Math.max(...indices.map(index => Math.abs(a[index] - b[index])));
}

function featheredTiles(alpha) {
    return new FeatheredTiles({ alpha, width: WIDTH, height: HEIGHT, radius: RADIUS });
}

describe('FeatheredTiles', () => {
    it('matches feathering the whole mask once prepared', () => {
        const alpha = disc();
        const tiles = featheredTiles(alpha);
        tiles.prepare({ x: 0, y: 0, width: WIDTH, height: HEIGHT });
        const whole = featherAlpha(alpha, WIDTH, HEIGHT, RADIUS);
        const all = Array.from(alpha.keys());
        expect(largestDifference(tiles.values, whole, all)).toBeLessThanOrEqual(1);
    });

    it('only feathers the tiles that were asked for', () => {
        const alpha = disc();
        const tiles = featheredTiles(alpha);
        tiles.prepare({ x: 0, y: 0, width: 10, height: 10 });
        expect(tiles.values[HEIGHT / 2 * WIDTH + 70]).toBe(0);
        expect(tiles.ready.filter(Boolean).length).toBe(1);
    });
});
