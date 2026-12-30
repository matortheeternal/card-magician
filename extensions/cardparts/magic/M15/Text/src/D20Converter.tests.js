import textToHTML from './textToHTML.js';
import { D20Converter } from './D20Converter.js';

describe('D20Converter', () => {
    cmTest.useGame('magic');

    const card = {
        name: 'Test Card',
        symbolOrder: 'standard',
        getLegendName: () => 'Test',
        parseSymbols: str => str.match(/\{[^{}]+\}/g) || [],
        symbolsToHTML: symbols => symbols.map(s => `<i class="ms">${s}</i>`).join(''),
        loyaltyShieldToHTML: cost => `<i class="loyalty">[${cost}]</i>`
    };

    it('renders alternating striped rows and normalizes range dashes', () => {
        const text = [
            'Flying',
            'When ~ enters, roll a d20.',
            '1—9 | Scry 1.',
            '10-19 | Scry 2.',
            '20 | Scry 3.'
        ].join('\n');
        const html = textToHTML(text, card, {
            structureConverters: [D20Converter]
        });
        expect(html).toBe(
            '<p>Flying</p>'
            + '<p>When Test Card enters, roll a d20.</p>'
            + '<div class="d20-table">\n'
            + '<div class="d20-row d20-stripe">'
            + '<span class="d20-range">1–9</span> '
            + '<span class="d20-divider">|</span> Scry 1.</div>\n'
            + '<div class="d20-row">'
            + '<span class="d20-range">10–19</span> '
            + '<span class="d20-divider">|</span> Scry 2.</div>\n'
            + '<div class="d20-row d20-stripe">'
            + '<span class="d20-range">20</span> '
            + '<span class="d20-divider">|</span> Scry 3.</div>\n'
            + '</div>'
        );
    });

    it('applies line converters inside d20 rows and supports forced labels', () => {
        const lineConverters = [{
            match: line => line.match(/^([^—]+) — (.+)$/),
            convert: match => `<i>${match[1]}</i> — ${match[2]}`
        }];
        const abilityWordHtml = textToHTML(
            '1 | Trapped! — You lose 3 life.\n2-20 | Gain 3 life.',
            card,
            { structureConverters: [D20Converter], lineConverters }
        );
        expect(abilityWordHtml).toContain('<i>Trapped!</i> — You lose 3 life.');

        const forcedHtml = textToHTML(
            'Flip a coin.\nHeads | Draw a card.\nTails | Lose 1 life.',
            card,
            { structureConverters: [D20Converter], forcedStructure: true }
        );
        expect(forcedHtml).toContain('<span class="d20-range">Heads</span>');
        expect(forcedHtml).toContain('<span class="d20-range">Tails</span>');
    });
});
