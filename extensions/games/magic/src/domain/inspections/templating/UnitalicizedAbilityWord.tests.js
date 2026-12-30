import { useGame } from '../../../../../../../src/shared/testing/gameFixture.js';
import UnitalicizedAbilityWord from './UnitalicizedAbilityWord.js';

describe('Unitalicized ability word inspection', () => {
    useGame('magic');

    const inspection = new UnitalicizedAbilityWord();

    function findings(rulesText, project = {}) {
        const front = {
            name: 'Hero', superType: 'Creature', power: '2', toughness: '2',
            rarity: 'common', rulesText
        };
        const card = { front };
        front.parent = () => card;
        return inspection.inspect([card], { cards: [], ...project });
    }

    it('flags unitalicized flavor words and offers underscore wrapping', () => {
        const text = 'Plot Armor — Prevent all damage.\n- Hero’s Reward — Scry 1.';
        const [first, second] = findings(text);
        expect(first.resolution).toEqual(jasmine.objectContaining({
            type: 'replace', expected: 'Plot Armor', replacement: '_Plot Armor_'
        }));
        expect(text.slice(first.location.start, first.location.end)).toBe('Plot Armor');
        expect(text.slice(second.location.start, second.location.end))
            .toBe('Hero’s Reward');
    });

    it('ignores canon/custom ability words, italic labels, keywords, and modals', () => {
        const project = {
            customAbilityWords: [{ name: 'Trailblaze' }],
            customKeywords: [{ name: 'Frostbite' }],
            customKeywordActions: [{ name: 'Blaze' }]
        };
        const text = [
            'Landfall — Draw a card.',
            'Trailblaze — Scry 1.',
            '_Plot Armor_ — Prevent all damage.',
            'Ward — Pay 2 life.',
            'Equip Knight — Pay 2 life.',
            'Frostbite 2 — Sacrifice a permanent.',
            'Blaze — Discard a card.',
            'To solve — You control five artifacts.',
            'Exhaust — {2}: Draw a card.',
            'Choose one — Draw a card or gain 2 life.',
            'I, II — Draw a card.'
        ].join('\n');
        expect(findings(text, project)).toEqual([]);
    });
});
