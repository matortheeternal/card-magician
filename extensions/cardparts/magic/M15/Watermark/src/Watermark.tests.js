import Watermark from './Watermark.js';

function makeContext(calls) {
    return {
        resolveAsset: path => `/assets/${path}`,
        maskedBlend(image, spotlight, mask) {
            calls.masked.push({ image, spotlight, mask });
            return {
                spotlight,
                publish: async () => `masked:${spotlight}`
            };
        },
        linearBlend(imgA, imgB, x1, y1, x2, y2) {
            const coords = [x1, y1, x2, y2];
            calls.blended.push({ a: imgA.spotlight, b: imgB.spotlight, coords });
            return {
                publish: async () => `blend:${imgA.spotlight}+${imgB.spotlight}`
            };
        }
    };
}

function makeCard(overrides = {}) {
    return {
        resolvedWatermark: { imageUrl: '/assets/tarkir/sultai.png', colored: false },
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

    it('uses gold spotlight for 3+ color cards', async () => {
        const calls = { masked: [], blended: [] };
        const card = makeCard({
            colorIdentity: {
                colors: [{ char: 'b' }, { char: 'g' }, { char: 'u' }],
                isLand: () => false
            },
            getCardColorKey: () => 'm'
        });

        const result = await new Watermark(card, makeContext(calls)).render();

        expect(result).toBe('masked:/assets/spotlight/m.png');
        expect(calls.blended).toEqual([]);
    });

    it('uses monocolor spotlight for 1-color cards', async () => {
        const calls = { masked: [], blended: [] };
        const card = makeCard({
            colorIdentity: {
                colors: [{ char: 'w' }],
                isLand: () => false
            },
            getCardColorKey: () => 'w'
        });

        const result = await new Watermark(card, makeContext(calls)).render();

        expect(result).toBe('masked:/assets/spotlight/w.png');
    });

    it('uses artifact and colorless spotlights for 0-color cards', async () => {
        const artifactCalls = { masked: [], blended: [] };
        const artifactCard = makeCard({ getCardColorKey: () => 'a' });
        const artifactWatermark = new Watermark(artifactCard, makeContext(artifactCalls));
        const artifactResult = await artifactWatermark.render();

        const colorlessCalls = { masked: [], blended: [] };
        const colorlessCard = makeCard({ getCardColorKey: () => 'c' });
        const colorlessCtx = makeContext(colorlessCalls);
        const colorlessResult = await new Watermark(colorlessCard, colorlessCtx).render();

        expect(artifactResult).toBe('masked:/assets/spotlight/a.png');
        expect(colorlessResult).toBe('masked:/assets/spotlight/c.png');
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

        expect(result).toBe('blend:/assets/spotlight/r.png+/assets/spotlight/w.png');
        expect(calls.blended).toEqual([{
            a: '/assets/spotlight/r.png',
            b: '/assets/spotlight/w.png',
            coords: [0.4, 0, 0.6, 0]
        }]);
    });

    it('uses land spotlights for lands and land overrides', async () => {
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

        expect(landResult).toBe('masked:/assets/spotlight/ml.png');
        expect(overrideResult).toBe('masked:/assets/spotlight/ul.png');
    });

    it('returns pre-colored watermarks unchanged', async () => {
        const calls = { masked: [], blended: [] };
        const card = makeCard({
            resolvedWatermark: { imageUrl: '/assets/mana/w.png', colored: true }
        });

        const result = await new Watermark(card, makeContext(calls)).render();

        expect(result).toBe('/assets/mana/w.png');
        expect(calls.masked).toEqual([]);
        expect(calls.blended).toEqual([]);
    });

    it('uses the dark or light spotlights of the watermark style', async () => {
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

        expect(darkResult).toBe('masked:/assets/spotlight/dark/w.png');
        expect(lightResult).toBe('masked:/assets/spotlight/light/ul.png');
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

        expect(result).toBe('masked:/assets/spotlight/rl.png');
        expect(calls.blended).toEqual([]);
    });
});
