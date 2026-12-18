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
        expect(spotlightColor('w', {}, COLORS)).toBe('#c8c8c8');
        expect(spotlightColor('w', { land: true }, COLORS)).toBe('#b4b4b4');
    });

    it('uses the colorless color for unknown keys', () => {
        expect(spotlightColor('x', {}, COLORS)).toBe('#969696');
        expect(spotlightColor('x', { land: true }, COLORS)).toBe('#787878');
    });

    it('shades the color toward black or white for dark and light styles', () => {
        expect(spotlightColor('w', { style: 'dark' }, COLORS)).toBe('#828282');
        expect(spotlightColor('w', { style: 'normal' }, COLORS)).toBe('#c8c8c8');
        const light = spotlightColor('u', { land: true, style: 'light' }, COLORS);
        expect(light).toBe('#94adcf');
    });

    it('gives custom colors the brightness of their recolor base', () => {
        customColors.o = { recolorBase: 'w', color: '#ff8000' };
        expect(spotlightColor('o', {}, COLORS)).toBe('#c86400');
        expect(spotlightColor('o', { land: true }, COLORS)).toBe('#b45a00');
        expect(spotlightColor('o', { style: 'dark' }, COLORS)).toBe('#824100');
    });

    it('prefers a listed color over a custom color', () => {
        customColors.w = { recolorBase: 'c', color: '#ff8000' };
        expect(spotlightColor('w', {}, COLORS)).toBe('#c8c8c8');
    });
});
