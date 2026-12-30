import { rulesTextToolbar } from './rulesTextToolbar.js';

describe('rules text toolbar', () => {
    const color = (id, isCustom = false) => ({ id, name: id, isCustom });
    const colors = [...'WUBRG'].map(id => color(id));
    let previousGame;

    beforeEach(() => {
        previousGame = window.activeGame;
        const orange = color('O', true);
        window.activeGame = { colors: { all: [...colors, orange], custom: [orange] } };
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    function symbols(commands) {
        return commands.map(command => command.symbol);
    }

    it('offers custom colored mana after green', () => {
        expect(symbols(rulesTextToolbar.primary).slice(5, 7)).toEqual(['{G}', '{O}']);
    });

    it('offers hybrid symbols for custom colors', () => {
        const extra = symbols(rulesTextToolbar.extra);
        expect(extra).toContain('{G/W}');
        expect(extra).toContain('{W/O}');
        expect(extra).toContain('{G/O}');
        expect(extra).toContain('{H/O}');
        expect(extra).toContain('{2/O}');
        expect(extra).toContain('{C/O}');
        expect(extra).toContain('{TK}');
        expect(extra).toContain('{P}');
        expect(extra).toContain('{H}');
    });

    it('toggles italic and bold formatting around selections and carets', () => {
        const find = glyph => rulesTextToolbar.primary.find(cmd => cmd.glyph === glyph);
        const bold = find('B');
        const italic = find('I');

        expect(italic.edit('Plot Armor — Win.', 0, 10)).toEqual({
            value: '_Plot Armor_ — Win.',
            selection: { start: 1, end: 11 }
        });
        expect(italic.edit('_Plot Armor_ — Win.', 1, 11)).toEqual({
            value: 'Plot Armor — Win.',
            selection: { start: 0, end: 10 }
        });
        expect(italic.edit('_Plot Armor_ — Win.', 0, 12)).toEqual({
            value: 'Plot Armor — Win.',
            selection: { start: 0, end: 10 }
        });
        expect(italic.edit('Draw a card.', 5, 5)).toEqual({
            value: 'Draw __a card.',
            selection: { start: 6, end: 6 }
        });
        expect(bold.edit('Draw a card.', 0, 4)).toEqual({
            value: '*Draw* a card.',
            selection: { start: 1, end: 5 }
        });
        expect(bold.edit('*Draw* a card.', 1, 5)).toEqual({
            value: 'Draw a card.',
            selection: { start: 0, end: 4 }
        });
    });
});
