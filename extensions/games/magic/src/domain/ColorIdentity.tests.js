import ColorIdentity, { getCardFaceColors } from './ColorIdentity.js';
import { ManaCost, symbolRegistry } from 'mana-scribe';

describe('card face colors', () => {
    function colors(face) {
        return getCardFaceColors(face).map(color => color.char);
    }

    it('handles a land starting with a tap symbol without crashing', () => {
        expect(colors({ superType: 'Land', rulesText: '{T}: Add {G}.' })).toEqual(['g']);
    });

    it('finds symbols after text and across multiple lines', () => {
        expect(colors({
            superType: 'Legendary Land',
            rulesText: 'Ability: {T}: Add {U}.\n{2}, {T}: Add {R} or {G}.'
        })).toEqual(['u', 'r', 'g']);
    });

    it('reads each text symbol as the rendered rules text does', () => {
        for (const symbol of ['{GU}', '{HW}', '{G/P}']) {
            const face = { superType: 'Land', rulesText: `{T}: Add ${symbol}.` };
            expect(colors(face)).withContext(symbol).toEqual([]);
        }
    });

    it('handles colorless lands and explicit overrides', () => {
        expect(colors({ superType: 'Land', rulesText: '{T}: Add {C}.' })).toEqual([]);
        expect(colors({
            superType: 'Land', rulesText: '{T}: Add {G}.', colorOverride: ['c']
        })).toEqual([]);
    });

    it('combines implicit land subtypes with rules-text symbols', () => {
        expect(colors({
            superType: 'Land', subType: 'Forest Island',
            rulesText: '{T}: Add {R}.',
        })).toEqual(['u', 'r', 'g']);
    });

    it('can derive automatic colors without changing the supplied override', () => {
        const face = { manaCost: ManaCost.parse('R'), colorOverride: ['g'] };
        const identity = ColorIdentity.fromCardFace(face, { includeOverride: false });
        expect(identity.colors.map(color => color.char)).toEqual(['r']);
        expect(face.colorOverride).toEqual(['g']);
        expect(colors(face)).toEqual(['g']);
    });

    it('uses mana cost rather than ability text for nonlands', () => {
        expect(colors({
            superType: 'Creature', manaCost: ManaCost.parse('1W'),
            rulesText: '{T}: Add {G}.'
        })).toEqual(['w']);
    });

    it('parses string mana costs from face models', () => {
        expect(colors({ manaCost: '1U' })).toEqual(['u']);
        expect(colors({ manaCost: '{2}{R}{G}' })).toEqual(['r', 'g']);
        expect(colors({ manaCost: '' })).toEqual([]);
    });
});

describe('custom colors', () => {
    function identity(cost) {
        return ColorIdentity.fromCardFace({ manaCost: ManaCost.parse(cost) });
    }

    beforeEach(() => symbolRegistry.addColor({ id: 'O', name: 'Orange' }));
    afterEach(() => symbolRegistry.remove('O'));

    it('includes custom colors after the base colors', () => {
        const { colors } = identity('{O}{W}');
        expect(colors.map(color => color.char)).toEqual(['w', 'o']);
    });

    it('uses a mono custom color as the card color key', () => {
        const face = { manaCost: ManaCost.parse('{2}{O}') };
        expect(ColorIdentity.fromCardFace(face).colorKey(face)).toBe('o');
    });

    it('accepts custom colors in a color override', () => {
        const face = { manaCost: ManaCost.parse('{2}') };
        const overridden = ColorIdentity.fromCardFace(face);
        overridden.setOverride('ol');
        expect(overridden.colors.map(color => color.char)).toEqual(['o']);
        expect(overridden.isLand()).toBeTrue();
        expect(overridden.colorKey(face)).toBe('o');
    });

    it('blends hybrids of base and custom colors', () => {
        const hybrid = identity('{W/O}');
        expect(hybrid.isHybrid()).toBeTrue();
        expect(hybrid.colors.map(color => color.char)).toEqual(['w', 'o']);
    });
});
