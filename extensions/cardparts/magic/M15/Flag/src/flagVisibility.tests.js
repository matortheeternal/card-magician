import { getFaceSymbolFamily, shouldShowFlag } from './computeFlag.js';
import FlagModule from '../main.js';

function makeFace(data = {}) {
    const face = {
        superType: '',
        subType: '',
        manaCost: '',
        rulesText: '',
        flagLeft: '',
        flagRight: '',
        faceSymbol: null,
        ...data
    };
    face.isLand = () => /\bland\b/i.test(face.superType ?? '');
    face.isTransform = () => /\btransform(ed)?\b/i.test(face.rulesText ?? '');
    face.getPrimaryType = () => (face.superType ?? '').trim();
    return face;
}

function makeDFC(frontData, backData) {
    const front = makeFace({
        id: 'front',
        isFrontDFC: () => true,
        isBackDFC: () => false,
        textToHTML: text => text,
        ...frontData
    });
    const back = makeFace({
        id: 'back',
        isFrontDFC: () => false,
        isBackDFC: () => true,
        textToHTML: text => text,
        ...backData
    });
    const parent = { front, back };
    front.parent = () => parent;
    back.parent = () => parent;
    return { parent, front, back };
}

describe('M15 Flag visibility and fitting', () => {
    describe('getFaceSymbolFamily', () => {
        it('classifies modal, transform, and unset face symbols', () => {
            expect(getFaceSymbolFamily('modal_front/autodetect')).toBe('modal');
            expect(getFaceSymbolFamily('modal_back/white')).toBe('modal');
            expect(getFaceSymbolFamily('day')).toBe('transform');
            expect(getFaceSymbolFamily('night')).toBe('transform');
            expect(getFaceSymbolFamily('moon')).toBe('transform');
            expect(getFaceSymbolFamily('eldrazi')).toBe('transform');
            expect(getFaceSymbolFamily('compass')).toBe('transform');
            expect(getFaceSymbolFamily('land')).toBe('transform');
            expect(getFaceSymbolFamily('closed_fan')).toBe('transform');
            expect(getFaceSymbolFamily('open_fan')).toBe('transform');
            expect(getFaceSymbolFamily('sparker/autodetect')).toBe('transform');
            expect(getFaceSymbolFamily('front_triangle')).toBe('transform');
            expect(getFaceSymbolFamily('back_triangle')).toBe('transform');
            expect(getFaceSymbolFamily('meld')).toBe('transform');
            expect(getFaceSymbolFamily(null)).toBeNull();
            expect(getFaceSymbolFamily('autodetect')).toBeNull();
            expect(getFaceSymbolFamily('none')).toBeNull();
            expect(getFaceSymbolFamily('lesson')).toBeNull();
        });
    });

    describe('shouldShowFlag', () => {
        it('hides the flag for transform symbols without transform text', () => {
            const { front, back } = makeDFC(
                { faceSymbol: 'day', rulesText: 'Create a token.' },
                { faceSymbol: 'night', rulesText: '{T}: Add {C}.' }
            );
            expect(shouldShowFlag(front)).toBe(false);
            expect(shouldShowFlag(back)).toBe(false);
        });

        it('shows the flag for modal symbols even with transform text', () => {
            const { front, back } = makeDFC(
                {
                    faceSymbol: 'modal_front/autodetect',
                    rulesText: 'Draw a card, then transform this creature.'
                },
                { faceSymbol: 'modal_back/autodetect', rulesText: 'Flying' }
            );
            expect(shouldShowFlag(front)).toBe(true);
            expect(shouldShowFlag(back)).toBe(true);
        });

        it('falls back to rules-text heuristic when no symbol family is set', () => {
            const transform = makeDFC(
                { faceSymbol: null, rulesText: '{6}: Transform ~.' },
                { faceSymbol: null, rulesText: 'Annihilator 2' }
            );
            expect(shouldShowFlag(transform.front)).toBe(false);
            expect(shouldShowFlag(transform.back)).toBe(false);

            const modal = makeDFC(
                { faceSymbol: null, rulesText: 'Flying' },
                { faceSymbol: null, rulesText: '{T}: Add {U}.' }
            );
            expect(shouldShowFlag(modal.front)).toBe(true);
            expect(shouldShowFlag(modal.back)).toBe(true);
        });

        it('returns false for single-faced cards', () => {
            const single = makeFace({
                faceSymbol: 'modal_front/autodetect',
                isFrontDFC: () => false,
                isBackDFC: () => false
            });
            expect(shouldShowFlag(single)).toBe(false);
        });
    });

    describe('FlagModule reactivity and rendering', () => {
        it('updates showFlag when faceSymbol changes on either face', () => {
            const { front, back } = makeDFC(
                { faceSymbol: 'day', rulesText: 'Haste' },
                { faceSymbol: 'night', rulesText: '{T}: Add {C}.' }
            );
            const module = new FlagModule(front, 'magic/M15/Flag');
            module.requestRender = () => {};
            module.updateFlagStyle = async () => {};
            module.flagStyle = '';
            module.bind(front, module.watch.bind(module));
            changed(front);

            expect(front.showFlag).toBe(false);

            front.faceSymbol = 'modal_front/autodetect';
            changed(front, 'faceSymbol');
            expect(front.showFlag).toBe(true);

            front.faceSymbol = 'autodetect';
            changed(front, 'faceSymbol');
            expect(front.showFlag).toBe(false);

            back.faceSymbol = 'modal_back/autodetect';
            changed(back, 'faceSymbol');
            expect(front.showFlag).toBe(true);

            back.faceSymbol = 'night';
            changed(back, 'faceSymbol');
            expect(front.showFlag).toBe(false);

            module.dispose();
        });

        it('renders flag-left and flag-right inside auto-fit-line elements', () => {
            const longRight = '{T}: Add {C} or one mana of any color.';
            const { front } = makeDFC(
                {
                    superType: 'Creature',
                    flagLeft: 'Custom Long Override',
                    flagRight: longRight,
                    faceSymbol: 'modal_front/autodetect'
                },
                { superType: 'Land', faceSymbol: 'modal_back/autodetect' }
            );
            const module = new FlagModule(front, 'magic/M15/Flag');
            module.requestRender = () => {};
            module.updateFlagStyle = async () => {};
            module.flagStyle = '';
            module.bind(front, module.watch.bind(module));
            changed(front);

            const html = module.render(front);
            expect(html).toContain('<auto-fit-line class="flag-left"');
            expect(html).toContain('Custom Long Override');
            expect(html).toContain('<auto-fit-line class="flag-right"');
            expect(html).toContain(longRight);

            module.dispose();
        });
    });
});
