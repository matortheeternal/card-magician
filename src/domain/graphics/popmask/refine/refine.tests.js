import GridMaxFlow from './GridMaxFlow.js';
import { distanceToNearest } from './distanceTransform.js';
import { refinePopmask } from './refinePopmask.js';

const SIZE = 60;
const RED = [220, 40, 30];
const BLUE = [30, 60, 200];

function squareImage(left, right) {
    const pixels = new Uint8ClampedArray(SIZE * SIZE * 4);
    for (let index = 0; index < SIZE * SIZE; index++) {
        const x = index % SIZE;
        const y = Math.floor(index / SIZE);
        const inside = x >= left && x < right && y >= left && y < right;
        pixels.set([...(inside ? RED : BLUE), 255], index * 4);
    }
    return pixels;
}

function paintedSquare(left, right) {
    return Uint8ClampedArray.from({ length: SIZE * SIZE }, (_, index) => {
        const x = index % SIZE;
        const y = Math.floor(index / SIZE);
        return x >= left && x < right && y >= left && y < right ? 255 : 0;
    });
}

function refineSquare(alpha) {
    return refinePopmask(squareImage(20, 40), alpha, SIZE, SIZE);
}

function alphaAt(alpha, x, y) {
    return alpha[y * SIZE + x];
}

describe('Popmask max flow', () => {
    it('cuts the cheapest edges between the source and sink', () => {
        const graph = new GridMaxFlow(2, 1);
        graph.setTerminals(0, 5, 0);
        graph.setTerminals(1, 0, 3);
        graph.setEdge(0, 0, 2);
        expect(graph.solve()).toBe(2);
        expect(graph.isSourceSide(0)).toBeTrue();
        expect(graph.isSourceSide(1)).toBeFalse();
    });
});

describe('Popmask distance transform', () => {
    it('measures the distance to the nearest target pixel', () => {
        const distances = distanceToNearest(index => index === 0, 4, 3);
        expect(distances[0]).toBe(0);
        expect(distances[3]).toBe(3);
        expect(distances[2 * 4 + 2]).toBeCloseTo(Math.SQRT2 * 2);
    });
});

describe('Popmask refinement', () => {
    it('trims paint that spills past the subject', () => {
        const refined = refineSquare(paintedSquare(12, 48));
        expect(alphaAt(refined, 30, 30)).toBe(255);
        expect(alphaAt(refined, 21, 21)).toBeGreaterThan(191);
        expect(alphaAt(refined, 14, 30)).toBeLessThan(64);
        expect(alphaAt(refined, 2, 2)).toBe(0);
    });

    it('grows paint out to the edges of the subject', () => {
        const refined = refineSquare(paintedSquare(24, 36));
        expect(alphaAt(refined, 21, 30)).toBeGreaterThan(191);
        expect(alphaAt(refined, 17, 30)).toBeLessThan(64);
    });

    it('refines separately painted areas on their own', () => {
        const alpha = paintedSquare(22, 38);
        alpha[2 * SIZE + 2] = 255;
        const refined = refineSquare(alpha);
        expect(alphaAt(refined, 30, 30)).toBe(255);
        expect(alphaAt(refined, 2, 2)).toBeLessThan(64);
    });
});
