import LandTypeModule from './main.js';

describe('Eighth LandTypeModule', () => {
    cmTest.useGame('magic');

    function renderType(card) {
        const module = new LandTypeModule(card, 'magic/Eighth/LandType');
        const superType = module.renderSuperType(card);
        const subType = module.renderSubType(card);
        module.dispose();
        return { superType, subType };
    }

    it('renders the supertype and subtype apart', () => {
        expect(renderType({ superType: 'Basic Land', subType: 'Plains' })).toEqual({
            superType: '<auto-fit-line>Basic Land</auto-fit-line>',
            subType: '<auto-fit-line>Plains</auto-fit-line>',
        });
    });

    it('renders an empty line for a land without a subtype', () => {
        expect(renderType({ superType: 'Land' }).subType)
            .toBe('<auto-fit-line></auto-fit-line>');
    });

    it('renders typographic quotes and escapes HTML', () => {
        expect(renderType({ superType: 'Land', subType: 'Urza\'s <Mine>' }).subType)
            .toBe('<auto-fit-line>Urza’s &lt;Mine&gt;</auto-fit-line>');
    });
});
