import { differenceHash, lumaValues } from './perceptualHash.js';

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
});
