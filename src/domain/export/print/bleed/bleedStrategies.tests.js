import { createBleedStrategy } from './bleedStrategies.js';

const WIDTH = 4;
const HEIGHT = 3;
const BLEED = 2;

function colorAt(x, y) {
    return [x * 60, y * 80, 100, 255];
}

function createTrim() {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d');
    for (let y = 0; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) {
            ctx.fillStyle = `rgba(${colorAt(x, y).join(',')})`;
            ctx.fillRect(x, y, 1, 1);
        }
    }
    return canvas;
}

function pixel(canvas, x, y) {
    const ctx = canvas.getContext('2d');
    return Array.from(ctx.getImageData(x, y, 1, 1).data);
}

function applyBleed(id, bleed = BLEED) {
    return createBleedStrategy(id).apply(createTrim(), bleed);
}

describe('bleed strategies', () => {
    it('surround the trim with bleed on every side', () => {
        const canvas = applyBleed('stretch');
        expect([canvas.width, canvas.height])
            .toEqual([WIDTH + BLEED * 2, HEIGHT + BLEED * 2]);
        expect(pixel(canvas, BLEED, BLEED)).toEqual(colorAt(0, 0));
        expect(pixel(canvas, BLEED + WIDTH - 1, BLEED + HEIGHT - 1))
            .toEqual(colorAt(WIDTH - 1, HEIGHT - 1));
    });

    it('leave the trim unchanged without bleed', () => {
        const canvas = applyBleed('mirror', 0);
        expect([canvas.width, canvas.height]).toEqual([WIDTH, HEIGHT]);
    });

    it('stretch the outermost pixels across the bleed', () => {
        const canvas = applyBleed('stretch');
        expect(pixel(canvas, 0, BLEED + 1)).toEqual(colorAt(0, 1));
        expect(pixel(canvas, 1, BLEED + 1)).toEqual(colorAt(0, 1));
        expect(pixel(canvas, BLEED + 2, 0)).toEqual(colorAt(2, 0));
        expect(pixel(canvas, WIDTH + BLEED * 2 - 1, BLEED))
            .toEqual(colorAt(WIDTH - 1, 0));
        expect(pixel(canvas, 0, 0)).toEqual(colorAt(0, 0));
        expect(pixel(canvas, WIDTH + BLEED * 2 - 1, HEIGHT + BLEED * 2 - 1))
            .toEqual(colorAt(WIDTH - 1, HEIGHT - 1));
    });

    it('mirror the pixels nearest each edge into the bleed', () => {
        const canvas = applyBleed('mirror');
        expect(pixel(canvas, 1, BLEED)).toEqual(colorAt(0, 0));
        expect(pixel(canvas, 0, BLEED)).toEqual(colorAt(1, 0));
        expect(pixel(canvas, BLEED, 1)).toEqual(colorAt(0, 0));
        expect(pixel(canvas, BLEED, 0)).toEqual(colorAt(0, 1));
        expect(pixel(canvas, BLEED + WIDTH, BLEED)).toEqual(colorAt(WIDTH - 1, 0));
        expect(pixel(canvas, BLEED + WIDTH + 1, BLEED)).toEqual(colorAt(WIDTH - 2, 0));
        expect(pixel(canvas, 0, 0)).toEqual(colorAt(1, 1));
    });

    it('fall back to the first strategy for an unknown id', () => {
        const canvas = applyBleed('removed-strategy');
        expect(pixel(canvas, 0, BLEED)).toEqual(colorAt(0, 0));
        expect(pixel(canvas, 1, BLEED)).toEqual(colorAt(0, 0));
    });
});
