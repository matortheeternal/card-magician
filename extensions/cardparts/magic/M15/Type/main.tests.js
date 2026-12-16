import TypeModule from './main.js';

describe('M15 TypeModule', () => {
    cmTest.useGame('magic');

    function renderType(superType, subType = '') {
        const card = { superType, subType };
        const module = new TypeModule(card, 'magic/M15/Type');
        const html = module.render(card);
        module.dispose();
        return { html, card };
    }

    it('renders typographic quotes in subtypes and supertypes', () => {
        expect(renderType('Land', 'Urza\'s Mine').html).toBe(
            '<auto-fit-line>Land — Urza’s Mine</auto-fit-line>'
        );
        expect(renderType('Urza\'s Artifact').html).toBe(
            '<auto-fit-line>Urza’s Artifact</auto-fit-line>'
        );
        expect(renderType('Creature', '"Hero" \'Scout\'').html).toBe(
            '<auto-fit-line>Creature — “Hero” ‘Scout’</auto-fit-line>'
        );
    });

    it('preserves already-curly quotes and escapes HTML', () => {
        expect(renderType('Land', 'Urza’s <Mine>').html).toBe(
            '<auto-fit-line>Land — Urza’s &lt;Mine&gt;</auto-fit-line>'
        );
    });

    it('does not mutate stored card type fields', () => {
        const { card } = renderType('Land', 'Urza\'s Tower');
        expect(card.superType).toBe('Land');
        expect(card.subType).toBe('Urza\'s Tower');
    });
});
