import {
    symbolAsset, notchPosition, NOTCH_CENTERS, BASE_SYMBOL_SIZE
} from './futureSymbol.js';

describe('futureSymbol', () => {
    it('resolves colored, hybrid, phyrexian, and generic symbols', () => {
        expect(symbolAsset('U').url).toContain('/assets/u.webp');
        expect(symbolAsset('B/G').url).toContain('/assets/bg.webp');
        expect(symbolAsset('G/B').url).toContain('/assets/bg.webp');
        expect(symbolAsset('W/P').url).toContain('/assets/pw.webp');

        expect(symbolAsset('5')).toEqual({ text: '5' });
        expect(symbolAsset('x')).toEqual({ text: 'X' });
        expect(symbolAsset('2/W')).toBeNull();
    });

    it('places up to six symbols on the measured notches at full size', () => {
        for (let i = 0; i < NOTCH_CENTERS.length; i++) {
            const pos = notchPosition(i, 6);
            expect(pos.x).toBe(NOTCH_CENTERS[i][0]);
            expect(pos.y).toBe(NOTCH_CENTERS[i][1]);
            expect(pos.size).toBe(BASE_SYMBOL_SIZE);
        }
    });

    it('interpolates and shrinks costs with more than six symbols', () => {
        const first = notchPosition(0, 8);
        const last = notchPosition(7, 8);
        expect(first.x).toBeCloseTo(NOTCH_CENTERS[0][0], 2);
        expect(last.x).toBeCloseTo(NOTCH_CENTERS[5][0], 2);
        expect(first.size).toBeLessThan(BASE_SYMBOL_SIZE);
    });
});
