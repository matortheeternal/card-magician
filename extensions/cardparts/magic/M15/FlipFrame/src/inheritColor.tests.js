import inheritColor from './inheritColor.js';

function upperIdentity(colors, { hybrid = false, multicolor = colors.length > 1 } = {}) {
    return {
        colors: colors.map(char => ({ char })),
        isHybrid: () => hybrid,
        isMulticolor: () => multicolor,
    };
}

function inheritedSource(upper) {
    const lower = { addColorSource: jasmine.createSpy('addColorSource') };
    inheritColor(upper, lower);
    const source = lower.addColorSource.calls.first().args;
    const [key, symbols, commanderOnly, anyColor] = source;
    return { key, symbols, commanderOnly, anyColor };
}

describe('inheritColor', () => {
    it('gives the lower half the colors of the upper half', () => {
        expect(inheritedSource(upperIdentity(['r', 'u']))).toEqual({
            key: 'flip',
            symbols: [
                { colors: ['r'], hybrid: false },
                { colors: ['u'], hybrid: false },
            ],
            commanderOnly: false,
            anyColor: false,
        });
    });

    it('keeps hybrid colors hybrid', () => {
        const upper = upperIdentity(['g', 'w'], { hybrid: true, multicolor: false });

        expect(inheritedSource(upper).symbols.every(symbol => symbol.hybrid)).toBeTrue();
    });

    it('keeps a gold card without colors gold', () => {
        const upper = upperIdentity([], { multicolor: true });

        expect(inheritedSource(upper).anyColor).toBeTrue();
    });
});
