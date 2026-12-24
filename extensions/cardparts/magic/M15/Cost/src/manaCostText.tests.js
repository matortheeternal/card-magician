import { manaCostToText, textToManaCost } from './manaCostText.js';

describe('M15 mana cost text', () => {
    cmTest.useGame('magic');

    function saveAndReload(text, symbolOrder) {
        const stored = textToManaCost(text, { symbolOrder }).toString(true, false);
        const reopened = activeGame.ManaScribe.ManaCost.parse(stored);
        return { stored, text: manaCostToText(reopened, { symbolOrder }) };
    }

    it('keeps the typed order when the symbol order is custom', () => {
        expect(saveAndReload('G2W', 'custom')).toEqual({
            stored: '{G}{2}{W}', text: 'G2W'
        });
        expect(saveAndReload('W3', 'custom')).toEqual({ stored: '{W}{3}', text: 'W3' });
    });

    it('sorts the symbols when the symbol order is not custom', () => {
        for (const symbolOrder of ['standard', undefined]) {
            expect(saveAndReload('G2W', symbolOrder)).toEqual({
                stored: '{2}{G}{W}', text: '2GW'
            });
        }
    });

    it('sorts a cost that was stored unsorted when the order is standard', () => {
        const manaCost = activeGame.ManaScribe.ManaCost.parse('{G}{2}{W}');
        expect(manaCostToText(manaCost, { symbolOrder: 'standard' })).toBe('2GW');
    });

    it('keeps braces when the cost would read differently without them', () => {
        for (const cost of ['{15}{2/W}', '{1}{2/W}', '{W}{1}{5}'])
            expect(saveAndReload(cost, 'custom')).toEqual({ stored: cost, text: cost });
        expect(saveAndReload('{2/W}{15}', 'standard').stored)
            .toBe(saveAndReload('{15}{2/W}', 'standard').stored);
        expect(saveAndReload('{15}{2/W}', 'standard').text).toBe('{15}{2/W}');
    });

    it('writes ordinary costs without braces', () => {
        expect(saveAndReload('{2}{W/U}{W/U}', 'standard').text).toBe('2W/UW/U');
        expect(saveAndReload('', 'standard')).toEqual({ stored: '', text: '' });
    });
});
