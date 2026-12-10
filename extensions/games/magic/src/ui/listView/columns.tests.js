import { useGame } from '../../../../../../src/shared/testing/gameFixture.js';
import { ManaCost } from 'mana-scribe';
import { buildColumns } from './columns.js';

describe('Magic card list columns', () => {
    useGame('magic');

    function columnValues(card) {
        return Object.fromEntries(buildColumns().map(column => [
            column.id, column.format?.(column.data(card)) ?? column.data(card)
        ]));
    }

    it('gives every column a stable unique id', () => {
        const ids = buildColumns().map(column => column.id);
        expect(ids.every(Boolean)).toBeTrue();
        expect(new Set(ids).size).toBe(ids.length);
    });

    it('describes card properties for the optional columns', () => {
        const card = new activeGame.Card({
            front: {
                name: 'Sky Knight', superType: 'Legendary Artifact Creature',
                subType: 'Human Knight', manaCost: ManaCost.parse('{1}{W}'), power: '2',
                toughness: '2', rulesText: 'Flying\n{T}: Add {U}.',
                illustrator: 'Ada Painter', rarity: 'uncommon'
            },
            tags: []
        });
        card.updateKeywords(activeProject);
        const values = columnValues(card);
        expect(values.typeLine).toBe('Legendary Artifact Creature — Human Knight');
        expect(values.type).toBe('Artifact Creature');
        expect(values.subtype).toBe('Human Knight');
        expect(values.colorIdentity).toBe('WU');
        expect(values.keywords).toBe('Flying');
        expect(values.illustrator).toBe('Ada Painter');
        expect(values.winRate).toMatch(/%$/);
    });
});
