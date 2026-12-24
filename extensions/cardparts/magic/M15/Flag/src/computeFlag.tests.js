import {
    computeFlagLeft, computeFlagRight, flagColorFace, resolveFlagLeft, resolveFlagRight
} from './computeFlag.js';
import FlagModule from '../main.js';

const PRIMARY_TYPES = new Map([
    'Artifact', 'Battle', 'Creature', 'Enchantment',
    'Instant', 'Land', 'Planeswalker', 'Sorcery'
].map(type => [type.toLowerCase(), type]));

const BASIC_LANDS = [
    ['plains', 'w'], ['island', 'u'], ['swamp', 'b'],
    ['mountain', 'r'], ['forest', 'g']
];

function makeManaCost(symbols, orderedSymbols = symbols) {
    const wrap = list => list.map(s => ({ toString: () => `{${s}}` }));
    return {
        symbols: wrap(symbols),
        orderedSymbols: wrap(orderedSymbols)
    };
}

function makeFace(data = {}) {
    const face = {
        superType: '',
        subType: '',
        manaCost: '',
        rulesText: '',
        flagLeft: '',
        flagRight: '',
        ...data
    };
    face.isLand = () => /\bland\b/i.test(face.superType ?? '');
    face.isTransform = () => /\btransform(ed)?\b/i.test(face.rulesText ?? '');
    face.getPrimaryType = () => (face.superType ?? '')
        .split(/\s+/)
        .map(word => PRIMARY_TYPES.get(word.toLowerCase()))
        .filter(Boolean)
        .join(' ');
    face.getImplicitLandSymbols = () => {
        if (!face.isLand()) return [];
        return BASIC_LANDS
            .filter(([name]) => new RegExp(`\\b${name}\\b`, 'i').test(face.subType ?? ''))
            .map(([, color]) => ({ colors: [color] }));
    };
    return face;
}

function makeMDFC(frontData, backData) {
    const front = makeFace({ id: 'front', ...frontData });
    const back = makeFace({ id: 'back', ...backData });
    const parent = { front, back };
    front.parent = () => parent;
    back.parent = () => parent;
    return { parent, front, back };
}

describe('M15 Flag autofill', () => {
    describe('computeFlagLeft', () => {
        it('returns Land for lands and strips supertypes', () => {
            expect(computeFlagLeft(makeFace({ superType: 'Land' }))).toBe('Land');
            expect(computeFlagLeft(makeFace({
                superType: 'Legendary Land'
            }))).toBe('Land');
            expect(computeFlagLeft(makeFace({
                superType: 'Basic Snow Land'
            }))).toBe('Land');
            expect(computeFlagLeft(makeFace({
                superType: 'Land', subType: 'Forest'
            }))).toBe('Land');
            expect(computeFlagLeft(makeFace({
                superType: 'Artifact Land'
            }))).toBe('Artifact Land');
        });

        it('returns the subtype for non-land faces with subtypes', () => {
            expect(computeFlagLeft(makeFace({
                superType: 'Creature', subType: 'Elephant'
            }))).toBe('Elephant');
            expect(computeFlagLeft(makeFace({
                superType: 'Legendary Snow Creature', subType: 'God'
            }))).toBe('God');
            expect(computeFlagLeft(makeFace({
                superType: 'Legendary Artifact', subType: 'Equipment'
            }))).toBe('Equipment');
            expect(computeFlagLeft(makeFace({
                superType: 'Legendary Artifact', subType: 'Vehicle'
            }))).toBe('Vehicle');
            expect(computeFlagLeft(makeFace({
                superType: 'Enchantment', subType: 'Aura'
            }))).toBe('Aura');
            expect(computeFlagLeft(makeFace({
                superType: 'Legendary Planeswalker', subType: 'Tibalt'
            }))).toBe('Tibalt');
        });

        it('picks the last subtype when multiple subtypes are present', () => {
            expect(computeFlagLeft(makeFace({
                superType: 'Legendary Creature', subType: 'Human Warlock'
            }))).toBe('Warlock');
            expect(computeFlagLeft(makeFace({
                superType: 'Creature', subType: 'Shapeshifter Rogue'
            }))).toBe('Rogue');
        });

        it('returns primary card types without supertypes when no subtype', () => {
            expect(computeFlagLeft(makeFace({ superType: 'Sorcery' }))).toBe('Sorcery');
            expect(computeFlagLeft(makeFace({ superType: 'Instant' }))).toBe('Instant');
            expect(computeFlagLeft(makeFace({
                superType: 'Legendary Snow Artifact'
            }))).toBe('Artifact');
            expect(computeFlagLeft(makeFace({
                superType: 'Legendary Enchantment'
            }))).toBe('Enchantment');
            expect(computeFlagLeft(makeFace({
                superType: 'Legendary Artifact Creature'
            }))).toBe('Artifact Creature');
        });

        it('handles custom superTypes and missing faces', () => {
            expect(computeFlagLeft(makeFace({ superType: 'Hero' }))).toBe('Hero');
            expect(computeFlagLeft(null)).toBe('');
        });
    });

    describe('computeFlagRight', () => {
        it('formats ManaCost instances in standard and custom symbol order', () => {
            expect(computeFlagRight(makeFace({
                manaCost: makeManaCost(['1', 'G', 'G'])
            }))).toBe('{1}{G}{G}');
            expect(computeFlagRight(makeFace({
                manaCost: makeManaCost(['B', '2', 'U'], ['2', 'U', 'B'])
            }))).toBe('{2}{U}{B}');
            expect(computeFlagRight(makeFace({
                manaCost: makeManaCost(['B', '2', 'U'], ['2', 'U', 'B']),
                symbolOrder: 'custom'
            }))).toBe('{B}{2}{U}');
        });

        it('extracts mana ability text for costless lands', () => {
            expect(computeFlagRight(makeFace({
                superType: 'Land',
                rulesText: 'Kazandu Valley enters the battlefield tapped.\n{T}: Add {G}.'
            }))).toBe('{T}: Add {G}.');
            expect(computeFlagRight(makeFace({
                superType: 'Land',
                rulesText:
                    'Burnwillow Clearing enters the battlefield tapped.\n'
                    + '{T}: Add {R} or {G}.'
            }))).toBe('{T}: Add {R} or {G}.');
            expect(computeFlagRight(makeFace({
                superType: 'Land',
                rulesText: '{T}, Pay 1 life: Add {B}.'
            }))).toBe('{T}, Pay 1 life: Add {B}.');
        });

        it('synthesizes mana ability text from implicit basic land types', () => {
            expect(computeFlagRight(makeFace({
                superType: 'Land', subType: 'Forest'
            }))).toBe('{T}: Add {G}.');
            expect(computeFlagRight(makeFace({
                superType: 'Land', subType: 'Island Mountain'
            }))).toBe('{T}: Add {U} or {R}.');
            expect(computeFlagRight(makeFace({
                superType: 'Land', subType: 'Plains Island Swamp'
            }))).toBe('{T}: Add {W}, {U}, or {B}.');
        });

        it('returns empty string for costless non-land faces', () => {
            expect(computeFlagRight(makeFace({
                superType: 'Sorcery',
                rulesText: 'Suspend 4—{U}\nTarget player draws three cards.'
            }))).toBe('');
        });
    });

    describe('resolveFlagLeft and resolveFlagRight', () => {
        it('prefers non-empty user overrides and does not mutate saved fields', () => {
            const { front, back } = makeMDFC(
                {
                    superType: 'Creature',
                    subType: 'Elephant',
                    manaCost: makeManaCost(['1', 'G', 'G']),
                    flagLeft: 'Custom Land',
                    flagRight: ''
                },
                {
                    superType: 'Land',
                    rulesText: '{T}: Add {G}.',
                    flagLeft: '',
                    flagRight: '{0}'
                }
            );

            expect(resolveFlagLeft(front)).toBe('Custom Land');
            expect(resolveFlagRight(front)).toBe('{T}: Add {G}.');
            expect(front.flagRight).toBe('');

            expect(resolveFlagLeft(back)).toBe('Elephant');
            expect(resolveFlagRight(back)).toBe('{0}');
            expect(back.flagLeft).toBe('');
        });
    });

    describe('flagColorFace', () => {
        it('uses the other face only on frames that ask for it', () => {
            const colored = { getCardColorKey: () => 'g' };
            const { front, back } = makeMDFC(colored, colored);
            expect(flagColorFace(front)).toBe(front);
            front.activeFrame = () => ({ flagShowsOtherFaceColor: false });
            expect(flagColorFace(front)).toBe(front);
            front.activeFrame = () => ({ flagShowsOtherFaceColor: true });
            expect(flagColorFace(front)).toBe(back);
        });

        it('keeps the own color without another face', () => {
            const single = makeFace({
                activeFrame: () => ({ flagShowsOtherFaceColor: true })
            });
            expect(flagColorFace(single)).toBe(single);
        });
    });

    describe('FlagModule reactivity', () => {
        it('updates flag when other face changes or overrides are cleared', () => {
            const { front, back } = makeMDFC(
                {
                    superType: 'Creature',
                    subType: 'Elephant',
                    manaCost: makeManaCost(['1', 'G', 'G']),
                    isFrontDFC: () => true,
                    isBackDFC: () => false,
                    textToHTML: text => text
                },
                {
                    superType: 'Land',
                    rulesText: '{T}: Add {G}.',
                    isFrontDFC: () => false,
                    isBackDFC: () => true,
                    textToHTML: text => text
                }
            );
            const module = new FlagModule(front, 'magic/M15/Flag');
            module.requestRender = () => {};
            module.updateFlagStyle = async () => {};
            module.flagStyle = '';
            module.bind(front, module.watch.bind(module));
            changed(front);

            expect(module.flagLeftText).toBe('Land');
            expect(module.flagRightHTML).toBe('{T}: Add {G}.');

            back.rulesText = '{T}: Add {U} or {G}.';
            changed(back, 'rulesText');
            expect(module.flagRightHTML).toBe('{T}: Add {U} or {G}.');

            front.flagLeft = 'Custom';
            changed(front, 'flagLeft');
            expect(module.flagLeftText).toBe('Custom');

            front.flagLeft = '';
            changed(front, 'flagLeft');
            expect(module.flagLeftText).toBe('Land');
            expect(front.flagLeft).toBe('');

            module.dispose();
        });
    });
});
