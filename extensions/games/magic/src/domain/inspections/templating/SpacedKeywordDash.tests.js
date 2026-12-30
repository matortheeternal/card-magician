import { useGame } from '../../../../../../../src/shared/testing/gameFixture.js';
import SpacedKeywordDash from './SpacedKeywordDash.js';

describe('Spaced keyword em dash inspection', () => {
    useGame('magic');

    const inspection = new SpacedKeywordDash();

    function findings(rulesText, project = {}) {
        const front = {
            name: 'Bear', superType: 'Creature', power: '2', toughness: '2',
            rarity: 'common', rulesText
        };
        const card = { front };
        front.parent = () => card;
        return inspection.inspect([card], { cards: [], ...project });
    }

    it('flags spaced em dashes on stock and custom keyword costs', () => {
        const text = 'Ward — Pay 2 life.\nSuspend 3 — Discard a card.\n'
            + 'Frostbite — Sacrifice a Snow permanent.';
        const project = { customKeywords: [{ name: 'Frostbite' }] };
        const [ward, suspend, frostbite] = findings(text, project);
        expect(ward.resolution).toEqual(jasmine.objectContaining({
            type: 'replace', expected: ' — ', replacement: '—'
        }));
        expect(text.slice(ward.location.start, ward.location.end)).toBe(' — ');
        expect(text.slice(suspend.location.start, suspend.location.end)).toBe(' — ');
        expect(text.slice(frostbite.location.start, frostbite.location.end)).toBe(' — ');
    });

    it('ignores unspaced dashes, ability words, and spaced upright headers', () => {
        const text = [
            'Ward—Pay 2 life.',
            'Landfall — Draw a card.',
            'Channel — {2}, Discard this card: Draw a card.',
            'To solve — You control five artifacts.',
            'Exhaust — {2}: Draw a card.',
            'Plot Armor — Prevent all damage.'
        ].join('\n');
        expect(findings(text)).toEqual([]);
    });
});
