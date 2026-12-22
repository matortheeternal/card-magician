import { blockSums, differenceHash, lumaValues } from './perceptualHash.js';

function grid(valueAt) {
    const values = [];
    for (let y = 0; y < 8; y++)
        for (let x = 0; x < 9; x++) values.push(valueAt(x, y));
    return values;
}

describe('Perceptual hashes', () => {
    it('sets a bit wherever a pixel is brighter than the one to its left', () => {
        expect(differenceHash(grid(x => x))).toBe('ffffffffffffffff');
        expect(differenceHash(grid(x => -x))).toBe('0000000000000000');
        const firstRow = grid((x, y) => (y === 0 ? x : 0));
        const lastRow = grid((x, y) => (y === 7 ? x : 0));
        expect(differenceHash(firstRow)).toBe('ff00000000000000');
        expect(differenceHash(lastRow)).toBe('00000000000000ff');
    });

    it('weighs colour channels by perceived brightness', () => {
        const rgba = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255]);
        const [red, green] = lumaValues(rgba);
        expect(green).toBeGreaterThan(red);
    });

    it('sums brightness over 16 pixel blocks', () => {
        const width = 144;
        const rgba = new Uint8ClampedArray(width * 128 * 4);
        for (let index = 0; index < rgba.length; index += 4) {
            const x = (index / 4) % width;
            rgba.fill(x < 16 ? 0 : 255, index, index + 3);
        }
        const sums = blockSums(rgba);
        expect(sums.length).toBe(72);
        expect(sums[0]).toBe(0);
        expect(sums[1]).toBeCloseTo(255 * 256);
        expect(differenceHash(sums)).toBe('8080808080808080');
    });
});
