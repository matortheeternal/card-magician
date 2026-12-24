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

describe('any-color lands', () => {
    function land(rulesText, extra = {}) {
        const face = { superType: 'Land', rulesText, ...extra };
        return { face, identity: ColorIdentity.fromCardFace(face) };
    }

    const goldWordings = [
        '{T}: Add one mana of any color.',
        '{T}: Add three mana of any one color.',
        '{5}, {T}: Add five mana in any combination of colors.',
        '{T}: Add one mana of the chosen color.',
        '{T}: Add {B} or one mana of the chosen color.',
        '{T}: Add one mana of any color that a land an opponent controls could produce.',
        '{T}: Add one mana of any type that a land you control could produce.',
    ];

    for (const rulesText of goldWordings) {
        it(`treats "${rulesText}" as a gold land without an indicator`, () => {
            const { face, identity } = land(rulesText);
            expect(identity.isMulticolor()).toBeTrue();
            expect(identity.colorKey(face)).toBe('m');
            expect(identity.isHybrid()).toBeFalse();
            expect(identity.indicatorColors).toEqual([]);
        });
    }

    it('keeps commander color identity colorless for any-color lands', () => {
        const city = { superType: 'Land', rulesText: '{T}: Add one mana of any color.' };
        expect(ColorIdentity.commanderColors(city)).toEqual([]);
        const gate = {
            superType: 'Land',
            rulesText: '{T}: Add {B} or one mana of the chosen color.'
        };
        expect(ColorIdentity.commanderColors(gate)).toEqual(['b']);
    });

    it('does not mark nonlands as multicolor from any-color mana abilities', () => {
        const rock = {
            superType: 'Artifact',
            rulesText: '{T}: Add one mana of any color.'
        };
        const identity = ColorIdentity.fromCardFace(rock);
        expect(identity.isMulticolor()).toBeFalse();
        expect(identity.colorKey(rock)).toBe('a');
    });

    const nonGoldLandWordings = [
        '{T}: Create a Treasure token. (It\'s an artifact with '
            + '"{T}, Sacrifice this token: Add one mana of any color.")',
        'You may spend mana as though it were mana of any color.',
        '{T}: Add {C}. You may spend mana as though it were mana of any color.',
        '{T}: Add {C}, and you may spend it as though it were mana of any color.',
        'As this land enters, choose a color.\n'
            + 'Creatures you control have protection from the chosen color.',
        '{T}: Create a 0/1 token with "{T}: Add one mana of any color."',
        'Permanents you control have “{T}: Add two mana of any one color.”',
        '{T}: Add {C}.',
        '{T}, Pay 1 life, Sacrifice this land: Search your library for a Plains '
            + 'or Island card, put it onto the battlefield, then shuffle.',
    ];

    for (const rulesText of nonGoldLandWordings) {
        it(`keeps non-any-color land wording colorless: "${rulesText}"`, () => {
            const { face, identity } = land(rulesText);
            expect(identity.isMulticolor()).toBeFalse();
            expect(identity.colorKey(face)).toBe('c');
            expect(identity.hasAnyColorSource()).toBeFalse();
        });
    }

    it('keeps named-color and basic lands unchanged', () => {
        const dual = land('{T}: Add {W} or {U}.');
        expect(dual.identity.colors.map(c => c.char)).toEqual(['w', 'u']);
        expect(dual.identity.hasAnyColorSource()).toBeFalse();
        const forest = land('', { superType: 'Basic Land', subType: 'Forest' });
        expect(forest.identity.colorKey(forest.face)).toBe('g');
        expect(forest.identity.isMulticolor()).toBeFalse();
    });

    it('lets an explicit color override win over any-color detection', () => {
        const colorless = land('{T}: Add one mana of any color.', {
            colorOverride: ['c']
        });
        expect(colorless.identity.isMulticolor()).toBeFalse();
        expect(colorless.identity.isColorless()).toBeTrue();
        expect(colorless.identity.colorKey(colorless.face)).toBe('c');

        const green = land('{T}: Add one mana of any color.', {
            colorOverride: ['g']
        });
        expect(green.identity.isMulticolor()).toBeFalse();
        expect(green.identity.colorKey(green.face)).toBe('g');
        expect(green.identity.indicatorColors.map(c => c.char)).toEqual(['g']);
    });
});
