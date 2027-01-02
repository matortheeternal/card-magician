import {
    colorize, colorVariationMask, combineBlend, linearBlend, maskBlend, maskBlendColor,
    maskImage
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

        it('smoothly resamples a smaller mask to the source size', () => {
            const source = paint(4, 2, Array(8).fill(RED));
            const mask = paint(2, 1, gray(255, 0));
            const alphas = pixelsOf(maskImage(source, mask)).map(p => p[3]);
            expect(alphas[0]).toBe(255);
            expect(alphas[3]).toBe(0);
            expect(alphas[1]).toBeGreaterThan(alphas[2]);
            expect(alphas.slice(0, 4)).toEqual(alphas.slice(4, 8));
        });

        it('resamples a larger mask down to the source size', () => {
            const source = paint(2, 1, [RED, RED]);
            const mask = paint(4, 2, [
                ...gray(255, 255, 0, 0),
                ...gray(255, 255, 0, 0)
            ]);
            const alphas = pixelsOf(maskImage(source, mask)).map(p => p[3]);
            expect(alphas).toEqual([255, 0]);
        });
    });

    describe('combineBlend', () => {
        it('upscales a smaller input to match the larger image', () => {
            const large = paint(4, 2, Array(8).fill([200, 100, 50, 255]));
            const small = paint(2, 1, [[255, 255, 255, 255], [0, 0, 0, 255]]);
            const result = combineBlend(small, large, 'multiply');
            expect(result.width).toBe(4);
            expect(result.height).toBe(2);
            const pixels = pixelsOf(result);
            expect(pixels[0]).toEqual([200, 100, 50, 255]);
            expect(pixels[3]).toEqual([0, 0, 0, 255]);
        });
    });

    describe('linearBlend', () => {
        function expectNearPixel(actual, expected, tolerance = 1) {
            actual.forEach((channel, index) => {
                const diff = Math.abs(channel - expected[index]);
                expect(diff).toBeLessThanOrEqual(tolerance);
            });
        }

        it('preserves opacity across the blend for half-transparent images', () => {
            const leftColor = [200, 40, 20, 204];
            const rightColor = [10, 60, 220, 204];
            const img1 = paint(5, 1, Array(5).fill(leftColor));
            const img2 = paint(5, 1, Array(5).fill(rightColor));
            const pixels = pixelsOf(linearBlend(img1, img2, 0.2, 0, 0.8, 0));

            expectNearPixel(pixels[0], leftColor);
            expectNearPixel(pixels[2], [105, 50, 120, 204]);
            expectNearPixel(pixels[4], rightColor);
        });

        it('blends two opaque images without changing their colors', () => {
            const img1 = paint(5, 1, Array(5).fill(RED));
            const img2 = paint(5, 1, Array(5).fill(BLUE));
            const pixels = pixelsOf(linearBlend(img1, img2, 0.2, 0, 0.8, 0));

            expect(pixels[0]).toEqual(RED);
            expectNearPixel(pixels[2], [105, 50, 120, 255]);
            expect(pixels[4]).toEqual(BLUE);
        });

        it('upscales a smaller input to match the larger image', () => {
            const small = paint(2, 1, [RED, RED]);
            const large = paint(4, 2, Array(8).fill(BLUE));
            const result = linearBlend(small, large, 0.4, 0, 0.6, 0);
            expect(result.width).toBe(4);
            expect(result.height).toBe(2);
            const pixels = pixelsOf(result);
            expect(pixels[0]).toEqual(RED);
            expect(pixels[3]).toEqual(BLUE);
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

        it('preserves the larger resolution when blending mixed sizes', () => {
            const small = paint(2, 1, [RED, RED]);
            const large = paint(4, 1, Array(4).fill(BLUE));
            const mask = paint(4, 1, gray(255, 255, 0, 0));
            const result = maskBlend(small, large, mask);
            expect(result.width).toBe(4);
            expect(pixelsOf(result)).toEqual([RED, RED, BLUE, BLUE]);
        });
    });

    describe('maskBlendColor', () => {
        it('mixes the color in where the mask is dark', () => {
            const base = paint(3, 1, [RED, RED, RED]);
            const mask = paint(3, 1, gray(255, 0, 102));
            const pixels = pixelsOf(maskBlendColor(base, mask, '#0a3cdc'));
            expect(pixels[0]).toEqual(RED);
            expect(pixels[1]).toEqual(BLUE);
            expect(pixels[2]).toEqual([86, 52, 140, 255]);
        });

        it('keeps the size and transparency of the image', () => {
            const base = paint(2, 1, [[0, 0, 0, 0], [0, 0, 0, 128]]);
            const mask = paint(4, 2, Array(8).fill([0, 0, 0, 255]));
            const result = maskBlendColor(base, mask, '#0a3cdc');
            expect([result.width, result.height]).toEqual([2, 1]);
            expect(pixelsOf(result).map(pixel => pixel[3])).toEqual([0, 128]);
        });
    });
});
