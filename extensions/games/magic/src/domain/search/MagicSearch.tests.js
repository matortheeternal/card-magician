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

describe('Magic search text fit', () => {
    useGame('magic');

    const LONG_RULES = [
        'Flying, vigilance, trample',
        'When this creature enters, exile target nonland permanent an opponent '
            + 'controls until this creature leaves the battlefield.',
        'At the beginning of your upkeep, you may pay {2}{W}. If you do, create a 1/1 '
            + 'white Spirit creature token with flying.',
        'Whenever another creature you control dies, put a +1/+1 counter on this '
            + 'creature.'
    ].join('\n');

    function card(front, back) {
        const base = { template: 'magic/M15/Main', superType: 'Instant' };
        const data = { front: { ...base, ...front } };
        if (back) data.back = { template: 'magic/M15/Main', ...back };
        return new activeGame.Card(data);
    }

    let cards;
    beforeAll(() => {
        cards = [
            card({ name: 'Short', rulesText: 'Draw a card.' }),
            card({ name: 'Long', rulesText: LONG_RULES }),
            card({
                name: 'Flavored', rulesText: 'Draw a card.',
                flavorText: 'Knowledge is a blade.'
            }),
            card({
                name: 'Walker', template: 'magic/M15/Walker',
                rulesText: '+1: Draw a card.'
            }),
            card(
                { name: 'Front', rulesText: LONG_RULES },
                { name: 'Back', rulesText: 'Draw a card.' }
            )
        ];
    });

    const names = query => activeGame.filter(cards, query).map(c => c.front.name);

    afterEach(() => { delete activeProject.targetMinFontSize; });

    it('finds cards whose rules text shrinks below a size in px', () => {
        expect(names('textsize<15')).toEqual(['Long']);
        expect(names('textscale>=19')).toEqual(['Short', 'Flavored']);
    });

    it('finds cards with room for flavor text at the target minimum size', () => {
        expect(names('fitsft=2')).toEqual(['Short', 'Flavored']);
        expect(names('-has:flavor fitsft=2')).toEqual(['Short']);
    });

    it('uses the project target minimum font size', () => {
        expect(names('fitsft=1')).not.toContain('Long');
        activeProject.targetMinFontSize = 12;
        expect(names('fitsft=1')).toContain('Long');
    });

    it('skips double-faced cards and faces without a text box profile', () => {
        expect(names('textsize>0')).not.toContain('Front');
        expect(names('textsize>0')).not.toContain('Walker');
    });
});
