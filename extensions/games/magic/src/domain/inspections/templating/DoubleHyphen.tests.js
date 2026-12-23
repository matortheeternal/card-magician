import { useGame } from '../../../../../../../src/shared/testing/gameFixture.js';
import DoubleHyphen from './DoubleHyphen.js';

describe('Double hyphen inspection', () => {
    useGame('magic');

    const inspection = new DoubleHyphen();

    function findings(rulesText) {
        const front = {
            name: 'Bear', superType: 'Creature', power: '2', toughness: '2',
            rarity: 'common', rulesText
        };
        const card = { front };
        front.parent = () => card;
        return inspection.inspect([card], { cards: [] });
    }

    it('offers an em dash for each double hyphen', () => {
        const text = 'Landfall -- Draw a card.\nChoose one --';
        const [landfall, modal] = findings(text);
        expect(landfall.resolution).toEqual(jasmine.objectContaining({
            type: 'replace', expected: '--', replacement: '—'
        }));
        expect(landfall.location).toEqual(jasmine.objectContaining({
            field: 'rulesText', start: 9, end: 11
        }));
        expect(modal.location.start).toBe(text.lastIndexOf('--'));
    });

    it('ignores single hyphens and em dashes', () => {
        expect(findings('Landfall — Target creature gets -1/-1.')).toEqual([]);
    });
});
