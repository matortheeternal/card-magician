import Watermark from './Watermark.js';
import spotlightColor from './spotlightColor.js';
import COLORS from '../assets/spotlightColors.json' with { type: 'json' };

function makeContext(calls) {
    return {
        maskedColorBlend(image, mask, color) {
            calls.masked.push({ image, mask, color });
            return {
                color,
                publish: async () => `masked:${color}`
            };
        },
        linearBlend(imgA, imgB, x1, y1, x2, y2) {
            const coords = [x1, y1, x2, y2];
            calls.blended.push({ a: imgA.color, b: imgB.color, coords });
            return {
                publish: async () => `blend:${imgA.color}+${imgB.color}`
            };
        }
    };
}

function makeCard(overrides = {}) {
    return {
        resolvedWatermark: { imageUrl: '/assets/tarkir/sultai.webp', colored: false },
        colorIdentity: {
            colors: [],
            isLand: () => false
        },
        getCardColorKey: () => 'c',
        isLand: () => false,
        activeFrame: () => null,
        ...overrides
    };
}

describe('Watermark', () => {
    let previousGame;

    beforeEach(() => {
        previousGame = window.activeGame;
        window.activeGame = {
            customManaSymbols: { customColor: () => null }
        };
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    it('uses the gold color for 3+ color cards', async () => {
        const calls = { masked: [], blended: [] };
        const card = makeCard({
            colorIdentity: {
                colors: [{ char: 'b' }, { char: 'g' }, { char: 'u' }],
                isLand: () => false
            },
            getCardColorKey: () => 'm'
        });

        const result = await new Watermark(card, makeContext(calls)).render();

        expect(result).toBe(`masked:${COLORS.m}`);
        expect(calls.blended).toEqual([]);
        expect(calls.masked[0].mask).toBe('/assets/tarkir/sultai.webp');
    });

    it('uses the card color for 1-color cards', async () => {
        const calls = { masked: [], blended: [] };
        const card = makeCard({
            colorIdentity: {
                colors: [{ char: 'w' }],
                isLand: () => false
            },
            getCardColorKey: () => 'w'
        });

        const result = await new Watermark(card, makeContext(calls)).render();

        expect(result).toBe(`masked:${COLORS.w}`);
    });

    it('uses artifact and colorless colors for 0-color cards', async () => {
        const artifactCalls = { masked: [], blended: [] };
        const artifactCard = makeCard({ getCardColorKey: () => 'a' });
        const artifactWatermark = new Watermark(artifactCard, makeContext(artifactCalls));
        const artifactResult = await artifactWatermark.render();

        const colorlessCalls = { masked: [], blended: [] };
        const colorlessCard = makeCard({ getCardColorKey: () => 'c' });
        const colorlessCtx = makeContext(colorlessCalls);
        const colorlessResult = await new Watermark(colorlessCard, colorlessCtx).render();

        expect(artifactResult).toBe(`masked:${COLORS.a}`);
        expect(colorlessResult).toBe(`masked:${COLORS.c}`);
    });

    it('blends both colors in hybrid order for 2-color cards', async () => {
        const calls = { masked: [], blended: [] };
        const card = makeCard({
            colorIdentity: {
                colors: [{ char: 'w' }, { char: 'r' }],
                isLand: () => false
            },
            getCardColorKey: () => 'm',
            activeFrame: () => ({
                getHybridOrder: (_card, c1, c2) => [c2, c1]
            })
        });

        const result = await new Watermark(card, makeContext(calls)).render();

        expect(result).toBe(`blend:${COLORS.r}+${COLORS.w}`);
        expect(calls.blended).toEqual([{
            a: COLORS.r,
            b: COLORS.w,
            coords: [0.4, 0, 0.6, 0]
        }]);
    });

    it('uses land colors for lands and land overrides', async () => {
        const landCalls = { masked: [], blended: [] };
        const landCard = makeCard({
            colorIdentity: {
                colors: [{ char: 'b' }, { char: 'g' }, { char: 'u' }],
                isLand: () => false
            },
            getCardColorKey: () => 'm',
            isLand: () => true
        });
        const landResult = await new Watermark(landCard, makeContext(landCalls)).render();

        const overrideCalls = { masked: [], blended: [] };
        const overrideCard = makeCard({
            colorIdentity: {
                colors: [{ char: 'u' }],
                isLand: () => true
            },
            getCardColorKey: () => 'u'
        });
        const overrideWatermark = new Watermark(overrideCard, makeContext(overrideCalls));
        const overrideResult = await overrideWatermark.render();

        expect(landResult).toBe(`masked:${COLORS.ml}`);
        expect(overrideResult).toBe(`masked:${COLORS.ul}`);
    });

    it('returns pre-colored watermarks unchanged', async () => {
        const calls = { masked: [], blended: [] };
        const card = makeCard({
            resolvedWatermark: { imageUrl: '/assets/mana/w.webp', colored: true }
        });

        const result = await new Watermark(card, makeContext(calls)).render();

        expect(result).toBe('/assets/mana/w.webp');
        expect(calls.masked).toEqual([]);
        expect(calls.blended).toEqual([]);
    });

    it('shades the color for dark and light watermark styles', async () => {
        const darkCalls = { masked: [], blended: [] };
        const darkCard = makeCard({
            getCardColorKey: () => 'w',
            resolved: { watermarkStyle: 'dark/auto' }
        });
        const darkResult = await new Watermark(darkCard, makeContext(darkCalls)).render();

        const lightCalls = { masked: [], blended: [] };
        const lightCard = makeCard({
            getCardColorKey: () => 'u',
            isLand: () => true,
            resolved: { watermarkStyle: 'light/auto' }
        });
        const lightCtx = makeContext(lightCalls);
        const lightResult = await new Watermark(lightCard, lightCtx).render();

        expect(darkResult).toBe(`masked:${spotlightColor('w', { style: 'dark' })}`);
        const lightColor = spotlightColor('u', { land: true, style: 'light' });
        expect(lightResult).toBe(`masked:${lightColor}`);
    });

    it('uses the color of the watermark style over the card colors', async () => {
        const calls = { masked: [], blended: [] };
        const card = makeCard({
            colorIdentity: {
                colors: [{ char: 'w' }, { char: 'u' }],
                isLand: () => true
            },
            getCardColorKey: () => 'm',
            resolved: { watermarkStyle: 'normal/red' }
        });

        const result = await new Watermark(card, makeContext(calls)).render();

        expect(result).toBe(`masked:${COLORS.rl}`);
        expect(calls.blended).toEqual([]);
    });
});
