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
});
