import spotlightColor from './spotlightColor.js';
import {
    computeWatermarkStyle,
    parseWatermarkStyle,
    watermarkStyleOption
} from './watermarkStyle.js';

function makeCard({ colorKey = 'w', colors, land = false, side, ...rest } = {}) {
    return {
        frame: 'standard',
        colorIdentity: {
            colors: colors ?? [{ char: colorKey }],
            isLand: () => false
        },
        getCardColorKey: () => colorKey,
        isLand: () => land,
        isDFC: () => Boolean(side),
        isBackDFC: () => side === 'back',
        hasFaceSymbol: () => false,
        ...rest
    };
}

const twoColors = [{ char: 'w' }, { char: 'u' }];

describe('computeWatermarkStyle', () => {
    it('uses the style of frames with their own text boxes', () => {
        expect(computeWatermarkStyle(makeCard({ frame: 'inverted' }))).toBe('light');
        expect(computeWatermarkStyle(makeCard({ frame: 'devoid' }))).toBe('dark');
        expect(computeWatermarkStyle(makeCard({ frame: 'clear' }))).toBe('dark');
    });

    it('darkens watermarks on back faces', () => {
        expect(computeWatermarkStyle(makeCard({ side: 'back' }))).toBe('dark');
        expect(computeWatermarkStyle(makeCard({ side: 'front' }))).toBe('normal');
    });

    it('darkens watermarks on colorless text boxes', () => {
        expect(computeWatermarkStyle(makeCard({ colorKey: 'c' }))).toBe('dark');
        const front = makeCard({ colorKey: 'c', side: 'front' });
        expect(computeWatermarkStyle(front)).toBe('dark');
        const land = makeCard({ colorKey: 'c', land: true });
        expect(computeWatermarkStyle(land)).toBe('normal');
    });

    it('darkens watermarks on standard black land text boxes', () => {
        const land = makeCard({ colorKey: 'b', land: true });
        const faceSymbol = { ...land, hasFaceSymbol: () => true };
        expect(computeWatermarkStyle(land)).toBe('dark');
        expect(computeWatermarkStyle(faceSymbol)).toBe('normal');
        expect(computeWatermarkStyle(makeCard({ colorKey: 'b' }))).toBe('normal');
    });

    it('keeps the normal style on other M15 text boxes', () => {
        for (const colorKey of ['w', 'u', 'b', 'r', 'g', 'm', 'a'])
            expect(computeWatermarkStyle(makeCard({ colorKey }))).toBe('normal');
        const hybrid = makeCard({ colorKey: 'c', colors: twoColors });
        expect(computeWatermarkStyle(hybrid)).toBe('normal');
    });

    it('chooses classic styles by text box color', () => {
        const classic = props => computeWatermarkStyle(makeCard({
            frame: 'classic', ...props
        }));
        expect(classic({ colorKey: 'b' })).toBe('dark');
        expect(classic({ colorKey: 'g' })).toBe('light');
        expect(classic({ colorKey: 'r' })).toBe('normal');
        expect(classic({ colorKey: 'b', land: true })).toBe('light');
        expect(classic({ colorKey: 'c', colors: twoColors })).toBe('normal');
        const shifted = makeCard({ frame: 'shifted', colorKey: 'c' });
        expect(computeWatermarkStyle(shifted)).toBe('light');
    });

    it('ignores back faces on classic frames', () => {
        const card = makeCard({ frame: 'classic', colorKey: 'r', side: 'back' });
        expect(computeWatermarkStyle(card)).toBe('normal');
    });
});

describe('parseWatermarkStyle', () => {
    it('reads the style and color key', () => {
        expect(parseWatermarkStyle('dark/blue')).toEqual({ style: 'dark', color: 'u' });
        expect(parseWatermarkStyle('light/artifact'))
            .toEqual({ style: 'light', color: 'a' });
        expect(parseWatermarkStyle('normal/auto'))
            .toEqual({ style: 'normal', color: null });
    });

    it('falls back to the normal style with card colors', () => {
        expect(parseWatermarkStyle(undefined)).toEqual({ style: 'normal', color: null });
        expect(parseWatermarkStyle('auto')).toEqual({ style: 'normal', color: null });
    });
});

describe('watermarkStyleOption', () => {
    it('resolves auto to the computed style with card colors', () => {
        const [auto] = watermarkStyleOption().options;
        expect(auto.id).toBe('auto');
        expect(auto.compute(makeCard({ side: 'back' }))).toBe('dark/auto');
        expect(auto.compute(makeCard())).toBe('normal/auto');
    });

    it('offers auto and each color under each style', () => {
        const groups = watermarkStyleOption().options.slice(1);
        expect(groups.map(group => group.id)).toEqual(['dark', 'normal', 'light']);
        expect(groups[0].items.map(item => item.id)).toEqual([
            'dark/auto', 'dark/white', 'dark/blue', 'dark/black', 'dark/red',
            'dark/green', 'dark/multicolor', 'dark/colorless', 'dark/artifact'
        ]);
    });

    it('shows a swatch of the tint of each color', () => {
        const [dark] = watermarkStyleOption().options.slice(1);
        const white = dark.items[1];
        expect(white.swatchColor).toBe(spotlightColor('w', { style: 'dark' }));
        expect(white.swatchColor).toMatch(/^#[0-9a-f]{6}$/);
    });

    it('shows a swatch of the colors the card tints its watermark with', () => {
        const [auto] = watermarkStyleOption().options[1].items;
        const tint = color => spotlightColor(color, { land: false, style: 'dark' });
        const makeColored = (...colors) => ({
            colorIdentity: { colors: colors.map(char => ({ char })) },
            getCardColorKey: () => colors[0]
        });
        expect(auto.swatchColor(makeColored('u'))).toEqual([tint('u')]);
        expect(auto.swatchColor(makeColored('w', 'b'))).toEqual([tint('w'), tint('b')]);
    });
});
