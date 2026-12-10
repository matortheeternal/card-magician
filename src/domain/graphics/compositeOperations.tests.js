import {
    colorize, colorVariationMask, maskBlend, maskImage
} from './compositeOperations.js';

function paint(width, height, pixels) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const imageData = ctx.createImageData(width, height);
    imageData.data.set(pixels.flat());
    ctx.putImageData(imageData, 0, 0);
    return canvas;
}

function gray(...values) {
    return values.map(v => [v, v, v, 255]);
}

function pixelsOf(canvas) {
    const ctx = canvas.getContext('2d');
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = [];
    for (let i = 0; i < data.length; i += 4)
        pixels.push([...data.subarray(i, i + 4)]);
    return pixels;
}

const RED = [200, 40, 20, 255];
const BLUE = [10, 60, 220, 255];

describe('compositeOperations', () => {
    describe('colorize', () => {
        it('recolors where the mask is white and keeps pixels where it is black', () => {
            const source = paint(2, 1, gray(255, 255));
            const mask = paint(2, 1, gray(255, 0));
            const [recolored, kept] = pixelsOf(colorize(source, mask, '#e07b39'));
            expect(recolored).toEqual([224, 123, 57, 255]);
            expect(kept).toEqual([255, 255, 255, 255]);
        });

        it('applies shading and preserves alpha', () => {
            const source = paint(2, 1, [[128, 128, 128, 255], [255, 255, 255, 0]]);
            const mask = paint(2, 1, gray(255, 255));
            const [shaded, hidden] = pixelsOf(colorize(source, mask, '#ff0000'));
            expect(shaded[0]).toBe(128);
            expect(hidden[3]).toBe(0);
        });
    });

    describe('colorVariationMask', () => {
        it('ranges from the minimum where variants agree to white', () => {
            const variants = [RED, BLUE, RED, BLUE, RED].map(color => {
                return paint(2, 1, [color, [90, 90, 90, 255]]);
            });
            const [differs, agrees] = pixelsOf(colorVariationMask(...variants, 0.2));
            expect(differs[0]).toBe(255);
            expect(agrees[0]).toBe(51);
        });
    });

    describe('maskImage', () => {
        it('scales alpha by a same-sized mask', () => {
            const source = paint(2, 1, [RED, RED]);
            const mask = paint(2, 1, gray(255, 0));
            const alphas = pixelsOf(maskImage(source, mask)).map(p => p[3]);
            expect(alphas).toEqual([255, 0]);
        });

        it('samples a smaller mask by nearest lower pixel', () => {
            const source = paint(4, 2, Array(8).fill(RED));
            const mask = paint(2, 1, gray(255, 0));
            const alphas = pixelsOf(maskImage(source, mask)).map(p => p[3]);
            expect(alphas).toEqual([255, 255, 0, 0, 255, 255, 0, 0]);
        });

        it('samples a larger mask at scaled coordinates', () => {
            const source = paint(2, 1, [RED, RED]);
            const mask = paint(4, 2, [
                ...gray(255, 51, 0, 102),
                ...gray(0, 0, 0, 0)
            ]);
            const alphas = pixelsOf(maskImage(source, mask)).map(p => p[3]);
            expect(alphas).toEqual([255, 0]);
        });
    });

    describe('maskBlend', () => {
        it('mixes the second image in where the mask is dark', () => {
            const base = paint(3, 1, [RED, RED, RED]);
            const other = paint(3, 1, [BLUE, BLUE, BLUE]);
            const mask = paint(3, 1, gray(255, 0, 102));
            const pixels = pixelsOf(maskBlend(base, other, mask));
            expect(pixels[0]).toEqual(RED);
            expect(pixels[1]).toEqual(BLUE);
            expect(pixels[2]).toEqual([86, 52, 140, 255]);
        });

        it('samples a smaller second image and mask', () => {
            const base = paint(4, 1, Array(4).fill(RED));
            const other = paint(2, 1, [BLUE, RED]);
            const mask = paint(2, 1, gray(0, 255));
            const pixels = pixelsOf(maskBlend(base, other, mask));
            expect(pixels).toEqual([BLUE, BLUE, RED, RED]);
        });
    });
});
