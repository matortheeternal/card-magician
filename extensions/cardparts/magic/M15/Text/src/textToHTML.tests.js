import textToHTML from './textToHTML.js';

describe('textToHTML', () => {
    const card = {
        name: 'Test Card',
        symbolOrder: 'standard',
        getLegendName: () => 'Test',
        parseSymbols: str => str.match(/\{[^{}]+\}/g) || [],
        symbolsToHTML: symbols => symbols.map(s => `<i class="ms">${s}</i>`).join('')
    };

    const render = text => textToHTML(text, card);

    describe('underscore emphasis', () => {
        it('closes emphasis directly after a word', () => {
            expect(render('_Void_ — At the beginning of each combat, draw a card.')).toBe(
                '<p><em>Void</em> — At the beginning of each combat, draw a card.</p>'
            );
            expect(render('When _Corrupted_ Missionary enters, draw a card.')).toBe(
                '<p>When <em>Corrupted</em> Missionary enters, draw a card.</p>'
            );
        });

        it('closes emphasis directly after punctuation', () => {
            expect(render('_Mass Production —_ {2}, {T}: Create a token.')).toBe(
                '<p><em>Mass Production —</em> '
                + '<span class="symbol-block"><i class="ms">{2}</i>,</span> '
                + '<span class="symbol-block"><i class="ms">{T}</i>:</span> '
                + 'Create a token.</p>'
            );
            expect(render('Gain 3 _Interest_.')).toBe(
                '<p>Gain 3 <em>Interest</em>.</p>'
            );
            expect(render('As long as you are _Desperate_, draw a card.')).toBe(
                '<p>As long as you are <em>Desperate</em>, draw a card.</p>'
            );
        });

        it('handles repeated emphasis inside quotes', () => {
            const straight = 'Whenever an opponent says "_Gotcha!_" '
                + 'you may say "_Gotcha!_".';
            expect(render(straight)).toBe(
                '<p>Whenever an opponent says "<em>Gotcha!</em>" '
                + 'you may say "<em>Gotcha!</em>".</p>'
            );

            const curly = 'Whenever an opponent says “_Gotcha!_” '
                + 'you may say “_Gotcha!_”.';
            expect(render(curly)).toBe(
                '<p>Whenever an opponent says “<em>Gotcha!</em>” '
                + 'you may say “<em>Gotcha!</em>”.</p>'
            );

            expect(render('_“Gotcha!”_')).toBe('<p><em>“Gotcha!”</em></p>');
            expect(render('“_Gotcha!_”')).toBe('<q>“<em>Gotcha!</em>”</q>');
        });

        it('handles mid-word emphasis', () => {
            expect(render('un_known_ power')).toBe('<p>un<em>known</em> power</p>');
        });

        it('handles emphasis wrapping symbols', () => {
            expect(render('_{2}, {T}:_ Draw a card.')).toBe(
                '<p><em><span class="symbol-block"><i class="ms">{2}</i>,</span> '
                + '<span class="symbol-block"><i class="ms">{T}</i>:</span></em> '
                + 'Draw a card.</p>'
            );
            expect(render('"_{T}_"')).toBe(
                '<q>“<em><span class="symbol-block">'
                + '<i class="ms">{T}</i></span></em>”</q>'
            );
        });
    });

    describe('asterisk strong', () => {
        it('closes strong directly after words, punctuation, and quotes', () => {
            expect(render('Gain 3 *Interest*.')).toBe(
                '<p>Gain 3 <strong>Interest</strong>.</p>'
            );
            expect(render('As long as you are *Desperate*, draw a card.')).toBe(
                '<p>As long as you are <strong>Desperate</strong>, draw a card.</p>'
            );

            const straight = 'Whenever an opponent says "*Gotcha!*" '
                + 'you may say "*Gotcha!*".';
            expect(render(straight)).toBe(
                '<p>Whenever an opponent says "<strong>Gotcha!</strong>" '
                + 'you may say "<strong>Gotcha!</strong>".</p>'
            );

            const curly = 'Whenever an opponent says “*Gotcha!*” '
                + 'you may say “*Gotcha!*”.';
            expect(render(curly)).toBe(
                '<p>Whenever an opponent says “<strong>Gotcha!</strong>” '
                + 'you may say “<strong>Gotcha!</strong>”.</p>'
            );

            expect(render('*“Gotcha!”*')).toBe('<p><strong>“Gotcha!”</strong></p>');
        });

        it('handles mid-word strong and symbols wrapped in strong', () => {
            expect(render('un*known* power')).toBe(
                '<p>un<strong>known</strong> power</p>'
            );
            expect(render('*{T}* and "*{2}*"')).toBe(
                '<p><strong><span class="symbol-block">'
                + '<i class="ms">{T}</i></span></strong> '
                + 'and "<strong><span class="symbol-block">'
                + '<i class="ms">{2}</i></span></strong>"</p>'
            );
        });
    });

    describe('combined inline formatting', () => {
        it('handles nested emphasis, strong, and reminder text', () => {
            expect(render('_*both*_ and *_both_*')).toBe(
                '<p><em><strong>both</strong></em> and <strong><em>both</em></strong></p>'
            );
            expect(render('(_Reminder_ with *bold*)')).toBe(
                '<p><i>(<em>Reminder</em> with <strong>bold</strong>)</i></p>'
            );
        });
    });
});
