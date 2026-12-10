import { updateCustomRowTones } from './customRowTones.js';

describe('custom row tones', () => {
    afterEach(() => updateCustomRowTones([]));

    function toneRules() {
        const sheet = document.adoptedStyleSheets.at(-1);
        return [...sheet.cssRules];
    }

    it('tints rows of each custom color from its symbol color', () => {
        updateCustomRowTones([
            { id: 'O', color: '#e07b39' },
            { id: '"', color: '#3366ff' }
        ]);
        const [orange, quote] = toneRules();
        expect(orange.selectorText).toContain('[data-tone="custom-o"]');
        expect(orange.style.getPropertyValue('--card-row-tone')).toContain('#e07b39');
        expect(quote.style.getPropertyValue('--card-row-tone')).toContain('#3366ff');
    });
});
