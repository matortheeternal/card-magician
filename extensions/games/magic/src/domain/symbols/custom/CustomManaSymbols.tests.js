import { ActivationCost, ManaCost, symbolRegistry } from 'mana-scribe';
import CustomManaSymbols from './CustomManaSymbols.js';

const GLYPH = 'data:image/png;base64,iVBORw0KGgo=';

function decodeSvg({ url }) {
    return atob(url.slice('data:image/svg+xml;base64,'.length));
}

describe('Custom mana symbols', () => {
    const managers = { colors: { collection: [] }, symbols: { collection: [] } };
    const loadAsset = jasmine.createSpy('loadAsset').and.callFake(async path => {
        return `${GLYPH}#${path}`;
    });
    const customSymbols = new CustomManaSymbols(symbolRegistry, managers, loadAsset);

    async function register(...items) {
        managers.colors.collection = items.filter(item => !item.kind);
        managers.symbols.collection = items.filter(item => item.kind);
        await customSymbols.refresh();
        return items;
    }

    function artwork(text, size = 'flat') {
        const [symbol] = ActivationCost.parse(text).symbols;
        return customSymbols.artwork(symbol, size);
    }

    afterEach(() => register());

    it('registers each kind with mana-scribe', async () => {
        await register(
            { symbol: 'o', name: 'Orange', enabled: true },
            { symbol: 'M', name: 'Mechanical', kind: 'manaType' },
            { symbol: 'K', name: 'Kindling', kind: 'nonMana' }
        );
        expect(ManaCost.parse('{2}{O}').colors).toEqual(['O']);
        expect(ActivationCost.parse('{M}{K}').symbols.map(symbol => symbol.type))
            .toEqual(['typedMana', 'nonMana']);
        expect(ManaCost.parse('{K}').remainingStr).toBe('{K}');
    });

    it('skips items whose kind is unknown', async () => {
        await register({ symbol: 'O', name: 'Orange', kind: 'retired' });
        expect(customSymbols.isCustom('O')).toBeFalse();
        expect(symbolRegistry.colorKeys).not.toContain('O');
    });

    it('reports conflicts and keeps the symbols they conflict with', async () => {
        const [energy, blank, tap] = await register(
            { symbol: 'E', name: 'Ember', enabled: true },
            { symbol: '', name: 'Blank', enabled: true },
            { symbol: 'T', name: 'Teal', enabled: true }
        );
        expect(customSymbols.errorFor(energy)).toContain('already in use');
        expect(customSymbols.errorFor(blank)).toContain('single character');
        expect(customSymbols.errorFor(tap)).toContain('cannot be used');
        await register();
        expect(symbolRegistry.nonManaSymbolKeys).toContain('E');
        expect(ActivationCost.parse('{T}').symbols[0].type).toBe('tap');
    });

    it('retries a symbol once the conflicting one is removed', async () => {
        const [first, second] = await register(
            { symbol: 'O', name: 'Orange', enabled: true },
            { symbol: 'O', name: 'Ochre', kind: 'manaType' }
        );
        expect(customSymbols.errorFor(second)).toContain('already in use');
        await register(second);
        expect(customSymbols.errorFor(second)).toBe('');
        expect(customSymbols.errorFor(first)).toBe('');
        expect(symbolRegistry.manaTypeKeys).toContain('O');
    });

    it('registers enabled colors only', async () => {
        await register({ symbol: 'O', name: 'Orange', enabled: false });
        expect(customSymbols.isCustom('O')).toBeFalse();
        expect(symbolRegistry.colorKeys).not.toContain('O');
    });

    it('reserves M for multicolor', async () => {
        const [magenta] = await register({ symbol: 'm', name: 'Magenta', enabled: true });
        expect(customSymbols.errorFor(magenta)).toContain('reserved for multicolor');
        expect(symbolRegistry.colorKeys).not.toContain('M');
    });

    it('lists the letters that are still available', async () => {
        expect(customSymbols.availableLetters).toContain('O');
        expect(customSymbols.availableLetters).not.toContain('W');
        expect(customSymbols.availableLetters).not.toContain('T');
        await register({ symbol: 'O', name: 'Orange', enabled: true });
        expect(customSymbols.availableLetters).not.toContain('O');
    });

    it('draws a colored symbol from its color and glyph', async () => {
        await register({
            symbol: 'O', name: 'Orange', enabled: true, color: '#ff8800',
            glyph: { imageUrl: GLYPH }
        });
        const flat = decodeSvg(artwork('{O}'));
        expect(flat).toContain('fill="#ff8800"');
        expect(flat).toContain(`href="${GLYPH}"`);
        expect(flat).toContain('width="160" height="160"');
        expect(decodeSvg(artwork('{O}', 'tall'))).toContain('width="165" height="178"');
    });

    it('draws a letter without a glyph and ignores invalid colors', async () => {
        await register({ symbol: 'O', name: 'Orange', enabled: true, color: 'orange' });
        const svg = decodeSvg(artwork('{O}'));
        expect(svg).toContain('>O</text>');
        expect(svg).not.toContain('fill="orange"');
    });

    it('draws hybrids that combine custom and base colors', async () => {
        await register({ symbol: 'O', name: 'Orange', enabled: true, color: '#ff8800' });
        for (const text of ['{W/O}', '{2/O}', '{C/O}']) {
            const result = artwork(text);
            expect(result.oversized).withContext(text).toBeTrue();
            expect(decodeSvg(result)).withContext(text).toContain('fill="#ff8800"');
        }
        expect(decodeSvg(artwork('{W/O}'))).toContain('symbols/glyphs/w.webp');
        expect(decodeSvg(artwork('{2/O}'))).toContain('symbols/glyphs/2.webp');
        expect(decodeSvg(artwork('{O/H}'))).toContain('symbols/glyphs/h.webp');
    });

    it('uses a non-mana symbol image as is', async () => {
        await register({
            symbol: 'K', name: 'Kindling', kind: 'nonMana', image: { imageUrl: 'k.png' }
        });
        expect(artwork('{K}')).toEqual({ url: 'k.png', oversized: false });
    });

    it('finds custom colors by card color key', async () => {
        await register(
            { symbol: 'O', name: 'Orange', enabled: true, color: '#ff8800' },
            { symbol: 'M', name: 'Mechanical', kind: 'manaType' }
        );
        expect(customSymbols.customColor('o').color).toBe('#ff8800');
        expect(customSymbols.customColor('m')).toBeNull();
        expect(customSymbols.customColor('w')).toBeNull();
        expect(customSymbols.customColors.map(symbol => symbol.id)).toEqual(['O']);
        expect(customSymbols.customColor('o').name).toBe('Orange');
    });

    it('recolors from white assets unless another base color is chosen', async () => {
        await register(
            { symbol: 'O', name: 'Orange', enabled: true },
            { symbol: 'V', name: 'Verdigris', enabled: true, recolorBase: 'g' },
            { symbol: 'K', name: 'Khaki', enabled: true, recolorBase: 'x' }
        );
        expect(customSymbols.customColor('o').recolorBase).toBe('w');
        expect(customSymbols.customColor('v').recolorBase).toBe('g');
        expect(customSymbols.customColor('k').recolorBase).toBe('w');
    });

    it('reads cardskin colors from the manifest unless set', async () => {
        const definition = { color: '#9c92b3', recolorBase: 'u' };
        const skin = { metadata: { colors: { i: definition } }, glyphUrl: () => null };
        const previousGame = window.activeGame;
        window.activeGame = { getCardskin: () => skin };
        try {
            const cardskin = { id: 'voyager', color: 'i' };
            const violet = '#8000ff';
            await register(
                { symbol: 'I', name: 'Silver', enabled: true, cardskin },
                { symbol: 'V', name: 'Violet', enabled: true, cardskin, color: violet }
            );
            expect(customSymbols.customColor('i').color).toBe('#9c92b3');
            expect(customSymbols.customColor('i').recolorBase).toBe('u');
            expect(customSymbols.customColor('v').color).toBe(violet);
        } finally {
            window.activeGame = previousGame;
        }
    });

    it('checks the pie of a cardskin color with one unless turned off', async () => {
        const skin = { metadata: { colors: {} }, glyphUrl: () => null, pie: () => ({}) };
        const previousGame = window.activeGame;
        window.activeGame = { getCardskin: () => skin };
        try {
            const cardskin = { id: 'voyager', color: 'i' };
            await register(
                { symbol: 'I', name: 'Silver', enabled: true, cardskin },
                {
                    symbol: 'V', name: 'Vapor', enabled: true, cardskin,
                    checkColorPie: false
                }
            );
            expect(customSymbols.customColor('i').checksColorPie).toBeTrue();
            expect(customSymbols.customColor('v').checksColorPie).toBeFalse();
        } finally {
            window.activeGame = previousGame;
        }
    });

    it('leaves built-in symbols to the asset renderer', async () => {
        await register({ symbol: 'O', name: 'Orange', enabled: true });
        for (const text of ['{W}', '{W/U}', '{2/W}', '{T}', '{E}'])
            expect(artwork(text)).withContext(text).toBeNull();
    });
});
