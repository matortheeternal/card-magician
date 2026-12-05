import { useGame } from '../../../../src/shared/testing/gameFixture.js';

describe('MagicCard keywords', () => {
    useGame('magic');

    it('lowercases keywords saved by earlier versions', () => {
        const card = new activeGame.Card({ front: {}, keywords: ['Flying'] });
        expect(card.keywords).toEqual(['flying']);
    });
});
