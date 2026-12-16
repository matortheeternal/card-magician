import NameModule from './main.js';

describe('M15 NameModule', () => {
    cmTest.useGame('magic');

    function renderName(name) {
        const card = { name };
        const module = new NameModule(card, 'magic/M15/Name');
        const html = module.render(card);
        module.dispose();
        return { html, card };
    }

    it('renders apostrophes and quotes with typographic characters', () => {
        expect(renderName('Urza\'s Folly').html).toBe(
            '<auto-fit-line>Urza’s Folly</auto-fit-line>'
        );
        expect(renderName('"Ach! Hans, Run!"').html).toBe(
            '<auto-fit-line>“Ach! Hans, Run!”</auto-fit-line>'
        );
        expect(renderName('Jhoira\'s \'Progress\'').html).toBe(
            '<auto-fit-line>Jhoira’s ‘Progress’</auto-fit-line>'
        );
    });

    it('preserves already-curly quotes and escapes HTML', () => {
        expect(renderName('Urza’s “Folly” & <Test>').html).toBe(
            '<auto-fit-line>Urza’s “Folly” &amp; &lt;Test&gt;</auto-fit-line>'
        );
    });

    it('does not mutate stored card.name data', () => {
        const { card } = renderName('Urza\'s Folly');
        expect(card.name).toBe('Urza\'s Folly');
    });
});
