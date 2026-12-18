import spotlightColor from './spotlightColor.js';

const COLORS = {
    w: '#c8c8c8', c: '#969696', wl: '#b4b4b4', cl: '#787878', ul: '#295b9f'
};

describe('spotlightColor', () => {
    let previousGame;
    let customColors;

    beforeEach(() => {
        previousGame = window.activeGame;
        customColors = {};
        window.activeGame = {
            customManaSymbols: { customColor: key => customColors[key] ?? null }
        };
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    it('uses the listed color of a key', () => {
        expect(spotlightColor(COLORS, 'w')).toBe('#c8c8c8');
        expect(spotlightColor(COLORS, 'w', { land: true })).toBe('#b4b4b4');
    });

    it('uses the colorless color for unknown keys', () => {
        expect(spotlightColor(COLORS, 'x')).toBe('#969696');
        expect(spotlightColor(COLORS, 'x', { land: true })).toBe('#787878');
    });

    it('shades the color toward black or white for dark and light styles', () => {
        expect(spotlightColor(COLORS, 'w', { style: 'dark' })).toBe('#828282');
        expect(spotlightColor(COLORS, 'w', { style: 'normal' })).toBe('#c8c8c8');
        expect(spotlightColor(COLORS, 'u', { land: true, style: 'light' }))
            .toBe('#94adcf');
    });

    it('gives custom colors the brightness of their recolor base', () => {
        customColors.o = { recolorBase: 'w', color: '#ff8000' };
        expect(spotlightColor(COLORS, 'o')).toBe('#c86400');
        expect(spotlightColor(COLORS, 'o', { land: true })).toBe('#b45a00');
        expect(spotlightColor(COLORS, 'o', { style: 'dark' })).toBe('#824100');
    });

    it('prefers a listed color over a custom color', () => {
        customColors.w = { recolorBase: 'c', color: '#ff8000' };
        expect(spotlightColor(COLORS, 'w')).toBe('#c8c8c8');
    });
});
