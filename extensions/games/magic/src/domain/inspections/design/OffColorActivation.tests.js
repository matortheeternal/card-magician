import { useGame } from '../../../../../../../src/shared/testing/gameFixture.js';
import OffColorActivation from './OffColorActivation.js';

describe('Off-color activation inspection', () => {
    useGame('magic');

    const inspection = new OffColorActivation();

    function flagged(fields) {
        const front = {
            name: 'Bear', superType: 'Creature', power: '2', toughness: '2',
            rarity: 'common', manaCost: '{1}{R}', ...fields
        };
        const card = { front };
        front.parent = () => card;
        return inspection.inspect([card], {}).length > 0;
    }

    it('accepts custom colors in color overrides', () => {
        activeGame.ManaScribe.symbolRegistry.addColor({ id: 'O', name: 'Orange' });
        try {
            const rulesText = '{O}, {T}: Draw a card.';
            expect(flagged({ rulesText })).toBeTrue();
            expect(flagged({ rulesText, colorOverride: ['o'] })).toBeFalse();
        } finally {
            activeGame.ManaScribe.symbolRegistry.remove('O');
        }
    });
});
