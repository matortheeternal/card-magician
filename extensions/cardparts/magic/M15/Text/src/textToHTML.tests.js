import textToHTML from './textToHTML.js';
import { LevelConverter } from './LevelConverter.js';
import { StationConverter } from './StationConverter.js';
import statBoxConverters from './statBox/statBoxConverters.js';

describe('textToHTML', () => {
    cmTest.useGame('magic');

    const card = {
        name: 'Test Card',
        symbolOrder: 'standard',
        getLegendName: () => 'Test',
        parseSymbols: str => str.match(/\{[^{}]+\}/g) || [],
        symbolsToHTML: symbols => symbols.map(s => `<i class="ms">${s}</i>`).join(''),
        loyaltyShieldToHTML: cost => `<i class="loyalty">[${cost}]</i>`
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
                '<p>Whenever an opponent says “<em>Gotcha!</em>” '
                + 'you may say “<em>Gotcha!</em>”.</p>'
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
                '<p>Whenever an opponent says “<strong>Gotcha!</strong>” '
                + 'you may say “<strong>Gotcha!</strong>”.</p>'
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
                + 'and “<strong><span class="symbol-block">'
                + '<i class="ms">{2}</i></span></strong>”</p>'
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

    describe('typographic quotes', () => {
        it('converts apostrophes and possessives to right single quotes', () => {
            expect(render('It\'s that player\'s choice. It doesn\'t untap.')).toBe(
                '<p>It’s that player’s choice. It doesn’t untap.</p>'
            );
            expect(render('Urza\'s Saga and players\' hands.')).toBe(
                '<p>Urza’s Saga and players’ hands.</p>'
            );
        });

        it('converts double quotes and nested quotes in rules and flavor text', () => {
            expect(render('Create a token with "This creature can\'t block."')).toBe(
                '<p>Create a token with “This creature can’t block.”</p>'
            );
            expect(render('"They called it \'progress.\'"\n—Jhoira')).toBe(
                '<q>“They called it ‘progress.’”</q>'
                + '<cite class="italic">—Jhoira</cite>'
            );
            expect(render('"\'progress.\'"')).toBe('<q>“‘progress.’”</q>');
        });

        it('opens quotes after start, whitespace, brackets, dashes, and “', () => {
            expect(render('\'Start\' and "double"')).toBe(
                '<p>‘Start’ and “double”</p>'
            );
            expect(render('("paren") and [\'bracket\']')).toBe(
                '<p><i>(“paren”)</i> and [‘bracket’]</p>'
            );
            expect(render('—\'em\' and –"en"')).toBe(
                '<cite class="italic">—‘em’ and –“en”</cite>'
            );
            expect(render('He said —"now" and –\'then\'')).toBe(
                '<p>He said —“now” and –‘then’</p>'
            );
            expect(render('“\'inside curly\'”')).toBe(
                '<q>“‘inside curly’”</q>'
            );
        });

        it('preserves already-curly quotes unchanged', () => {
            expect(render('“Already ‘curly’—and ’tis.”')).toBe(
                '<q>“Already ‘curly’—and ’tis.”</q>'
            );
        });

        it('handles quotes adjacent to emphasis, strong, and symbols', () => {
            expect(render('_"Gotcha!"_')).toBe('<p><em>“Gotcha!”</em></p>');
            expect(render('He said _"hello"_.')).toBe(
                '<p>He said <em>“hello”</em>.</p>'
            );
            expect(render('"{T}: Draw a card."')).toBe(
                '<p><span class="symbol-block">'
                + '“<i class="ms">{T}</i>:</span> Draw a card.”</p>'
            );
            expect(render('Gain "{T}" now.')).toBe(
                '<p>Gain <span class="symbol-block">'
                + '“<i class="ms">{T}</i>”</span> now.</p>'
            );
        });

        it('converts quotes in expanded card and legend names', () => {
            const urzaCard = {
                ...card,
                name: 'Urza\'s Folly',
                getLegendName: () => 'Urza\'s'
            };
            expect(textToHTML('~ deals damage. @\'s power.', urzaCard)).toBe(
                '<p>Urza’s Folly deals damage. Urza’s’s power.</p>'
            );
        });

        it('resets opening quote state on each paragraph', () => {
            const text = 'It\'s a choice.\n"Draw a card."';
            expect(render(text)).toBe(
                '<p>It’s a choice.</p><q>“Draw a card.”</q>'
            );
        });

        it('preserves HTML markup and attributes from line converters', () => {
            const lineConverters = [{
                match: line => line.match(/^([^—]+) — (.+)$/),
                convert: match => `<i class="aw">${match[1]}</i> — ${match[2]}`
            }];
            const html = textToHTML(
                'Urza\'s Sight — "Draw a card."',
                card,
                { lineConverters }
            );
            expect(html).toBe(
                '<p><i class="aw">Urza’s Sight</i> — “Draw a card.”</p>'
            );
        });
    });

    describe('planeswalker loyalty shields', () => {
        it('renders inline loyalty shields and preserves surrounding punctuation', () => {
            const text = 'Planeswalkers you control have "[0]: Proliferate" '
                + 'and "[-12]: Win."';
            expect(render(text))
                .toBe(
                    '<p>Planeswalkers you control have '
                    + '<span class="symbol-block">“<i class="loyalty">[0]</i>:</span> '
                    + 'Proliferate” and '
                    + '<span class="symbol-block">“<i class="loyalty">[-12]</i>:</span> '
                    + 'Win.”</p>'
                );
            expect(render('Cost an additional [+3] to activate.')).toBe(
                '<p>Cost an additional '
                + '<span class="symbol-block"><i class="loyalty">[+3]</i></span> '
                + 'to activate.</p>'
            );
            expect(render('Pay [-X] or [+1]{T}.')).toBe(
                '<p>Pay <span class="symbol-block"><i class="loyalty">[-X]</i></span> '
                + 'or <span class="symbol-block"><i class="loyalty">[+1]</i></span>'
                + '<span class="symbol-block"><i class="ms">{T}</i>.</span></p>'
            );
        });

        it('leaves non-loyalty bracketed text unchanged', () => {
            expect(render('Choose [any] or [3] cards.')).toBe(
                '<p>Choose [any] or [3] cards.</p>'
            );
        });
    });

    describe('forced structure converters', () => {
        it('renders custom labels and symbols in forced leveler mode', () => {
            const text = 'Intro\nTIER {R}\n3/3\nHaste';
            const html = textToHTML(text, card, {
                structureConverters: [LevelConverter],
                forcedStructure: true
            });
            expect(html).toContain('<div class="level-label">TIER</div>');
            expect(html).toContain('<i class="ms">{R}</i>');
            expect(html).toContain('<div class="pt-text">3/3</div>');
            expect(html).toContain('<p>Haste</p>');
        });

        it('renders custom badges and symbols in forced station mode', () => {
            const text = 'Charge\n{W} | Lifelink\nMAX | Flying';
            const html = textToHTML(text, card, {
                structureConverters: [StationConverter],
                forcedStructure: true
            });
            expect(html).toContain('<i class="ms">{W}</i>');
            expect(html).toContain('<div>MAX</div>');
            expect(html).toContain('<p>Flying</p>');
        });

        it('renders forced stat boxes with compact hyphen syntax', () => {
            const text = 'Boss-4/4 (Reminder.)\nDeathtouch';
            const html = textToHTML(text, card, {
                structureConverters: statBoxConverters,
                forcedStructure: true
            });
            expect(html).toContain('<div class="stat-box">');
            expect(html).toContain('<div class="stat-box-pt">4/4</div>');
            expect(html).toContain('<p>Deathtouch</p>');
        });
    });
});
