import { symbolRegistry } from 'mana-scribe';
import MagicSymbols from './MagicSymbols.js';
import CustomManaSymbols from './custom/CustomManaSymbols.js';
import MagicColors from '../colors/MagicColors.js';

const GLYPH = 'data:image/png;base64,iVBORw0KGgo=';

describe('Magic game symbols', () => {
    const managers = { colors: { collection: [] }, symbols: { collection: [] } };
    const customManaSymbols = new CustomManaSymbols(
        symbolRegistry, managers, async () => GLYPH
    );
    const resolveAsset = path => `games/magic/assets/${path}`;
    const game = { resolveAsset, customManaSymbols };
    game.colors = new MagicColors(game);
    const symbols = new MagicSymbols(game);

    afterEach(async () => {
        managers.colors.collection = [];
        managers.symbols.collection = [];
        await customManaSymbols.refresh();
    });

    it('installs bound symbol methods without adding them to saved data', () => {
        const face = {};
        symbols.initializeCardFace(face);
        const parsed = face.parseSymbols('{W}{2}', false);
        expect(parsed.map(symbol => symbol.raw)).toEqual(['W', '2']);
        expect(face.symbolsToHTML(parsed, true))
            .toContain('games/magic/assets/symbols/tall/single/w.webp');
        expect(face.resolveColorSymbolIcon('w'))
            .toBe('/games/magic/assets/symbols/flat/single/w.webp');
        expect({ ...face }).toEqual({});
        symbols.initializeCardFace(face);
        expect(face.parseSymbols('{T}')[0].type).toBe('tap');
    });

    it('preserves authored order when requested and otherwise orders costs', () => {
        const text = '{G}{2}{W}';
        expect(symbols.parseSymbols(text, false).map(symbol => symbol.raw))
            .toEqual(['G', '2', 'W']);
        expect(symbols.parseSymbols(text).map(symbol => symbol.raw))
            .toEqual(['2', 'G', 'W']);
    });

    it('renders cost and ability symbols from game assets in both sizes', () => {
        const parsed = symbols.parseSymbols('{2}{W/U}{H/U}{T}{Q}');
        for (const [useTall, size] of [[false, 'flat'], [true, 'tall']]) {
            const html = symbols.symbolsToHTML(parsed, useTall);
            for (const path of ['num/2', 'hybrid2/wu', 'phyrexian/u', 'tap/t', 'tap/q'])
                expect(html).toContain(`games/magic/assets/symbols/${size}/${path}.webp`);
            expect(html).toContain('class="sym oversized"');
            const phyrexianUrl = `games/magic/assets/symbols/${size}/phyrexian/u.webp`;
            expect(html).toContain(
                `class="sym oversized" style="background-image: url('${phyrexianUrl}')"`
            );
        }
    });

    it('renders energy, ticket, pawprint, and phyrexian as currentColor SVGs', () => {
        for (const text of ['{E}', '{TK}', '{P}', '{H}']) {
            const html = symbols.symbolsToHTML(symbols.parseSymbols(text));
            expect(html).withContext(text).toContain('<abbr class="sym"><svg ');
            expect(html).withContext(text).toContain('fill="currentColor"');
            expect(html).withContext(text).not.toContain('background-image:');
            expect(html).withContext(text).not.toContain('<circle');
        }
    });

    it('renders planeswalker loyalty shields as inline currentColor SVGs', () => {
        for (const [cost, label] of [
            ['+3', '+3'], ['0', '0'], ['-12', '−12'], ['-x', '−X']
        ]) {
            const html = symbols.loyaltyShieldToHTML(cost);
            expect(html).withContext(cost).toContain('class="sym loyalty-shield"');
            expect(html).withContext(cost).toContain('fill="currentColor"');
            expect(html).withContext(cost).toContain(`>${label}</text>`);
        }
    });

    it('preserves the circle fallback for single-character symbols', () => {
        const html = symbols.symbolsToHTML([
            { type: 'custom', raw: 'a', colors: [] }
        ]);
        expect(html).toContain('games/magic/assets/symbols/flat/circle.webp');
        expect(html).toContain('>A</abbr>');
    });

    it('renders generated artwork for custom mana symbols', async () => {
        managers.colors.collection = [
            { symbol: 'o', name: 'Orange', enabled: true, color: '#ff8800' }
        ];
        managers.symbols.collection = [{
            symbol: 'K', name: 'Kindling', kind: 'nonMana', image: { imageUrl: 'k.png' }
        }];
        await customManaSymbols.refresh();
        const html = symbols.symbolsToHTML(symbols.parseSymbols('{O}{W/O}{K}', false));
        expect(html).toContain(
            `<abbr class="sym" style="background-image: url('data:image/svg+xml;base64,`
        );
        expect(html).toContain('class="sym oversized"');
        expect(html).toContain(`url('k.png')`);
        expect(html).not.toContain('single/o.webp');
        expect(html).not.toContain('hybrid2');
    });

    it('draws color icons for custom colors from their generated artwork', async () => {
        managers.colors.collection = [
            { symbol: 'i', name: 'Silver', enabled: true, color: '#9c92b3' }
        ];
        await customManaSymbols.refresh();
        const icon = symbols.resolveColorSymbolIcon('i');
        expect(icon).toMatch(/^data:image\/svg\+xml;base64,/);
        expect(atob(icon.split(',')[1])).toContain('fill="#9c92b3"');
    });

    it('uses individual icons for multicolor cards and one for hybrid mana', () => {
        const paths = cost => symbols.cardColorIcons({ front: { manaCost: cost } });
        const root = '/games/magic/assets/symbols/flat';
        const whiteBlue = [`${root}/single/w.webp`, `${root}/single/u.webp`];
        expect(paths('{U}{W}')).toEqual(whiteBlue);
        expect(paths('{W/U}{W/U}')).toEqual([`${root}/hybrid2/wu.webp`]);
        expect(paths('{W/U}{W}')).toEqual(whiteBlue);
        expect(paths('{2/W}')).toEqual([`${root}/hybrid2/2w.webp`]);
        expect(paths('{C/W}')).toEqual([`${root}/hybrid2/cw.webp`]);
        expect(paths('{3}')).toEqual([`${root}/single/c.webp`]);
    });

    it('includes custom colors in card icons, after the base colors', async () => {
        managers.colors.collection = [
            { symbol: 'o', name: 'Orange', enabled: true, color: '#ff8800' }
        ];
        await customManaSymbols.refresh();
        const paths = cost => symbols.cardColorIcons({ front: { manaCost: cost } });
        const [white, orange] = paths('{O}{W}');
        expect(white).toBe('/games/magic/assets/symbols/flat/single/w.webp');
        expect(atob(orange.split(',')[1])).toContain('fill="#ff8800"');
        const [hybrid, ...rest] = paths('{W/O}{W/O}');
        expect(rest).toEqual([]);
        expect(atob(hybrid.split(',')[1])).toContain('fill="#ff8800"');
    });

    it('resolves statistics icons without a cardpart dependency', () => {
        for (const color of ['w', 'u', 'b', 'r', 'g', 'c']) {
            expect(symbols.resolveColorSymbolIcon(color)).toBe(
                `/games/magic/assets/symbols/flat/single/${color}.webp`
            );
        }
        expect(symbols.resolveColorSymbolIcon('m'))
            .toBe('/games/magic/assets/multicolor.svg');
    });
});
