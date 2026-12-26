import ColorIndicatorModule from '../main.js';
import { orderIndicatorColors } from './indicatorOrder.js';

function makeColors(chars) {
    return [...chars].map(char => ({ char }));
}

function makeModule(blends) {
    const mod = Object.create(ColorIndicatorModule.prototype);
    mod.resolveAsset = path => `/assets/${path}`;
    mod.linearBlend = (img1, img2) => ({
        publish: async () => `linear(${img1},${img2})`
    });
    mod.maskedBlend = (base, overlay, mask) => {
        const label = `masked(${base},${overlay},${mask})`;
        blends.push({ base, overlay, mask });
        return {
            toString: () => label,
            publish: async () => label
        };
    };
    return mod;
}

function makeCard(chars, colorKey = chars[0] ?? 'c') {
    return {
        colorIdentity: { indicatorColors: makeColors(chars) },
        getCardColorKey: () => colorKey,
    };
}

describe('orderIndicatorColors', () => {
    it('orders all ten pairs as printed', () => {
        const cases = [
            ['wu', 'wu'],
            ['ub', 'ub'],
            ['br', 'br'],
            ['rg', 'rg'],
            ['wg', 'gw'],
            ['wb', 'wb'],
            ['ur', 'ur'],
            ['bg', 'bg'],
            ['wr', 'rw'],
            ['ug', 'gu'],
        ];
        for (const [input, expected] of cases) {
            const actual = orderIndicatorColors(makeColors(input))
                .map(c => c.char).join('');
            expect(actual).toBe(expected);
        }
    });

    it('orders all five shards canonically', () => {
        const cases = [
            ['wub', 'wub'],
            ['ubr', 'ubr'],
            ['brg', 'brg'],
            ['wrg', 'rgw'],
            ['wug', 'gwu'],
        ];
        for (const [input, expected] of cases) {
            const actual = orderIndicatorColors(makeColors(input))
                .map(c => c.char).join('');
            expect(actual).toBe(expected);
        }
    });

    it('orders all five wedges in modern WotC order', () => {
        const cases = [
            ['wbg', 'wbg'],
            ['wur', 'urw'],
            ['ubg', 'bgu'],
            ['wbr', 'rwb'],
            ['urg', 'gur'],
        ];
        for (const [input, expected] of cases) {
            const actual = orderIndicatorColors(makeColors(input))
                .map(c => c.char).join('');
            expect(actual).toBe(expected);
        }
    });

    it('orders all five four-color combinations starting after the omitted color', () => {
        const cases = [
            ['wubr', 'wubr'],
            ['ubrg', 'ubrg'],
            ['wbrg', 'brgw'],
            ['wurg', 'rgwu'],
            ['wubg', 'gwub'],
        ];
        for (const [input, expected] of cases) {
            const actual = orderIndicatorColors(makeColors(input))
                .map(c => c.char).join('');
            expect(actual).toBe(expected);
        }
    });

    it('orders five colors as WUBRG and preserves custom color order', () => {
        const five = orderIndicatorColors(makeColors('grbuw'))
            .map(c => c.char).join('');
        const custom = orderIndicatorColors(makeColors('wpx'))
            .map(c => c.char).join('');
        expect(five).toBe('wubrg');
        expect(custom).toBe('wpx');
    });
});

describe('ColorIndicatorModule.getIndicatorImage', () => {
    let previousGame;

    beforeEach(() => {
        previousGame = window.activeGame;
        window.activeGame = {
            customManaSymbols: { customColor: () => null },
        };
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    it('returns empty for zero colors and direct image for one color', async () => {
        const mod = makeModule([]);
        expect(await mod.getIndicatorImage(makeCard(''))).toBe('');
        expect(await mod.getIndicatorImage(makeCard('u', 'u')))
            .toBe('/assets/indicator/u.png');
    });

    it('uses linearBlend for two colors', async () => {
        const mod = makeModule([]);
        const result = await mod.getIndicatorImage(makeCard('wu'));
        expect(result).toBe('linear(/assets/indicator/w.png,/assets/indicator/u.png)');
    });

    it('puts the first color of a pair in canonical order upper left', async () => {
        const mod = makeModule([]);
        const result = await mod.getIndicatorImage(makeCard('wg'));
        expect(result).toBe('linear(/assets/indicator/g.png,/assets/indicator/w.png)');
    });

    it('composes 3-color wedges in canonical order with 3_* masks', async () => {
        const blends = [];
        const mod = makeModule(blends);
        await mod.getIndicatorImage(makeCard('wbr'));

        expect(blends.length).toBe(2);
        expect(blends[0].base).toBe('/assets/indicator/r.png');
        expect(blends[0].overlay).toBe('/assets/indicator/w.png');
        expect(blends[0].mask).toBe('/assets/masks/3_1.webp');
        expect(blends[1].overlay).toBe('/assets/indicator/b.png');
        expect(blends[1].mask).toBe('/assets/masks/3_2.webp');
    });

    it('composes 4-color indicators in canonical order with 4_* masks', async () => {
        const blends = [];
        const mod = makeModule(blends);
        await mod.getIndicatorImage(makeCard('wubg'));

        expect(blends.length).toBe(3);
        expect(blends[0].base).toBe('/assets/indicator/g.png');
        expect(blends[0].overlay).toBe('/assets/indicator/w.png');
        expect(blends[0].mask).toBe('/assets/masks/4_1.webp');
        expect(blends[1].overlay).toBe('/assets/indicator/u.png');
        expect(blends[1].mask).toBe('/assets/masks/4_2.webp');
        expect(blends[2].overlay).toBe('/assets/indicator/b.png');
        expect(blends[2].mask).toBe('/assets/masks/4_3.webp');
    });

    it('composes 5-color WUBRG indicators with 5_* masks', async () => {
        const blends = [];
        const mod = makeModule(blends);
        await mod.getIndicatorImage(makeCard('wubrg'));

        expect(blends.length).toBe(4);
        expect(blends[0].base).toBe('/assets/indicator/w.png');
        expect(blends.map(b => b.overlay)).toEqual([
            '/assets/indicator/u.png',
            '/assets/indicator/b.png',
            '/assets/indicator/r.png',
            '/assets/indicator/g.png',
        ]);
        expect(blends.map(b => b.mask)).toEqual([
            '/assets/masks/5_1.webp',
            '/assets/masks/5_2.webp',
            '/assets/masks/5_3.webp',
            '/assets/masks/5_4.webp',
        ]);
    });

    it('falls back to gold indicator for 6+ colors', async () => {
        const mod = makeModule([]);
        const result = await mod.getIndicatorImage(makeCard('wubrgp'));
        expect(result).toBe('/assets/indicator/m.png');
    });
});
