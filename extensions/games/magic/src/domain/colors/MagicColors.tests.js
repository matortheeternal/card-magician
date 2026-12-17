import { symbolRegistry } from 'mana-scribe';
import MagicColors from './MagicColors.js';
import CustomManaSymbols from '../symbols/custom/CustomManaSymbols.js';

const GLYPH = 'data:image/png;base64,iVBORw0KGgo=';

describe('Magic colors', () => {
    const managers = { colors: { collection: [] }, symbols: { collection: [] } };
    const customManaSymbols = new CustomManaSymbols(
        symbolRegistry, managers, async () => GLYPH
    );
    const game = { resolveAsset: path => `assets/${path}`, customManaSymbols };
    const colors = new MagicColors(game);

    async function useColors(...items) {
        managers.colors.collection = items;
        await customManaSymbols.refresh();
    }

    afterEach(() => useColors());

    it('lists the base colors in order', () => {
        expect(colors.all.map(color => color.key)).toEqual([...'wubrg']);
        expect(colors.all.map(color => color.name))
            .toEqual(['White', 'Blue', 'Black', 'Red', 'Green']);
        expect(colors.custom).toEqual([]);
    });

    it('lists custom colors after the base colors', async () => {
        await useColors({ symbol: 'O', name: 'Orange', enabled: true, color: '#ff8800' });
        const orange = colors.get('O');
        expect(colors.keys).toEqual([...'wubrgo']);
        expect(colors.custom.map(color => color.name)).toEqual(['Orange']);
        expect(orange).toEqual(jasmine.objectContaining({
            key: 'o', id: 'O', isCustom: true, chartColor: '#ff8800',
            tone: 'custom-o', tagStyle: 'custom-o'
        }));
        expect(orange.icon).toMatch(/^data:image\/svg\+xml;base64,/);
        expect(colors.index('o')).toBe(5);
    });

    it('describes base, multicolor and colorless colors', () => {
        expect(colors.get('W')).toEqual(jasmine.objectContaining({
            id: 'W', tone: 'white', tagStyle: 'ivory', chartColor: '#e8dca4'
        }));
        expect(colors.icon('w')).toBe('/assets/symbols/flat/single/w.webp');
        expect(colors.icon('m')).toBe('/assets/multicolor.svg');
        expect(colors.name('c')).toBe('Colorless');
        expect(colors.multicolor.tagStyle).toBe('neutral');
        expect(colors.has('m')).toBeFalse();
    });

    it('falls back for keys it does not know', () => {
        expect(colors.get('z')).toBeNull();
        expect(colors.name('z')).toBe('Z');
        expect(colors.icon('z')).toBe('/assets/symbols/flat/single/z.webp');
    });
});
