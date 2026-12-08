import { useGame } from '../../../../../../../src/shared/testing/gameFixture.js';
import { CARD_INSPECTIONS } from '../cardInspections.js';

function inspectionById(id) {
    return CARD_INSPECTIONS.find(inspection => inspection.id === id);
}

function cardWithRules(rulesText) {
    const front = {
        name: 'Bear',
        superType: 'Creature',
        power: '2',
        toughness: '2',
        rarity: 'common',
        rulesText
    };
    const result = { front };
    front.parent = () => result;
    return result;
}

function findings(id, rulesText, project = {}) {
    return inspectionById(id).inspect([cardWithRules(rulesText)], project);
}

describe('Oracle wording inspections', () => {
    useGame('magic');

    it('fixes unspaced ability-word em dashes while preserving non-mana ward', () => {
        const [dash] = findings(
            'wording-unspaced-ability-word-dash',
            'Landfall—Whenever a land you control enters, draw a card.'
        );
        expect(dash.resolution).toEqual(jasmine.objectContaining({
            type: 'replace',
            expected: 'Landfall—',
            replacement: 'Landfall — '
        }));

        expect(
            findings('wording-unspaced-ability-word-dash', 'Ward—Pay 2 life.')
        ).toEqual([]);
    });

    it('suggests replacements for P/T verb, duration, and modal delimiter errors', () => {
        const ptText = 'Target creature gains +2/+2 until the end of turn.';
        const [pt] = findings('wording-gains-pt', ptText);
        expect(pt.resolution.replacement).toBe('gets +2/+2');
        const [duration] = findings('wording-until-the-end-of-turn', ptText);
        expect(duration.resolution.replacement).toBe('until end of turn');

        const [modal] = findings(
            'wording-choose-mode-delimiter',
            'Choose one -\n• Draw a card.\n• Gain 2 life.'
        );
        expect(modal.resolution.replacement).toBe('Choose one —');
    });

    it('recovers downstream tags while keeping unrecognized text flagged', () => {
        const text = 'When this creature enters, you may reappropriate,'
            + ' then draw two cards.';
        const target = cardWithRules(text);
        const parsed = activeGame.oracleAssistance.parse(target.front, text, 1, {});
        expect(parsed.tags.has('draw')).toBeTrue();
        const unrecognized = inspectionById('unrecognized-text').inspect([target], {});
        expect(unrecognized.map(item => item.message)).toEqual(['you may reappropriate']);
    });
});
