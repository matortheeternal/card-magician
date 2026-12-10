import { useGame } from '../../../../../../src/shared/testing/gameFixture.js';

describe('Magic search custom colors', () => {
    useGame('magic');

    const orange = { id: 'O', name: 'Orange' };

    beforeEach(() => {
        activeGame.ManaScribe.symbolRegistry.addColor(orange);
        spyOn(activeGame.customManaSymbols, 'customColor')
            .and.callFake(key => (key === 'o' ? orange : null));
    });

    afterEach(() => activeGame.ManaScribe.symbolRegistry.remove('O'));

    function card(manaCost, rulesText = '') {
        const parsed = activeGame.ManaScribe.ManaCost.parse(manaCost);
        return new activeGame.Card({
            front: { superType: 'Creature', manaCost: parsed, rulesText }
        });
    }

    it('finds cards by custom color character and name', () => {
        const orangeCard = card('{1}{O}');
        const whiteCard = card('{1}{W}');
        const cards = [orangeCard, whiteCard];
        expect(activeGame.filter(cards, 'c=o')).toEqual([orangeCard]);
        expect(activeGame.filter(cards, 'c:orange')).toEqual([orangeCard]);
    });

    it('finds cards producing custom colored mana', () => {
        const producer = card('{1}', '{T}: Add {O}.');
        expect(activeGame.filter([producer, card('{1}')], 'produces:o'))
            .toEqual([producer]);
    });
});
