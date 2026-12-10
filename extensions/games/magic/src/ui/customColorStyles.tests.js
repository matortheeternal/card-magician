import { updateCustomColorStyles } from './customColorStyles.js';

describe('custom color styles', () => {
    afterEach(() => updateCustomColorStyles([]));

    function rules() {
        const sheet = document.adoptedStyleSheets.at(-1);
        return [...sheet.cssRules];
    }

    function customColor(key, chartColor) {
        return { tone: `custom-${key}`, tagStyle: `custom-${key}`, chartColor };
    }

    it('tints rows and tags of each custom color from its color', () => {
        updateCustomColorStyles([
            customColor('o', '#e07b39'), customColor('"', '#3366ff')
        ]);
        const [orangeRow, orangeTag, quoteRow] = rules();
        expect(orangeRow.selectorText).toContain('[data-tone="custom-o"]');
        expect(orangeRow.style.getPropertyValue('--card-row-tone')).toContain('#e07b39');
        expect(orangeTag.selectorText).toBe('[data-tag-style="custom-o"]');
        expect(orangeTag.style.getPropertyValue('--tag-border')).toContain('#e07b39');
        expect(quoteRow.style.getPropertyValue('--card-row-tone')).toContain('#3366ff');
    });
});
