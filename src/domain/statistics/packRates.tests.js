import { packRates } from './packRates.js';
import { prepareStatisticsRecords } from './prepareStatisticsRecords.js';
import StatisticsRegistry from './StatisticsRegistry.js';
import { queryStatistics } from './queryStatistics.js';

const cards = [
    { name: 'C1', rarity: 'c' }, { name: 'C2', rarity: 'c' },
    { name: 'R1', rarity: 'r' }, { name: 'M1', rarity: 'm' },
    { name: 'T1', rarity: 'c', token: true }
];
const filter = (pool, expression) => pool.filter(card => card.rarity === expression);
const rateOf = (rates, name) => rates.get(cards.find(card => card.name === name));

describe('Pack rates', () => {
    it('splits slot counts by pool weight and pool size', () => {
        const slots = [
            { count: 3, pool: [{ expression: 'c', weight: 1 }] },
            { count: '1', pool: [
                { expression: 'r', weight: '2' }, { expression: 'm', weight: 1 }
            ] }
        ];
        const { rates, emptyPools } = packRates(slots, cards, filter);
        expect(rateOf(rates, 'C1')).toBe(1);
        expect(rateOf(rates, 'T1')).toBe(1);
        expect(rateOf(rates, 'R1')).toBeCloseTo(2 / 3);
        expect(rateOf(rates, 'M1')).toBeCloseTo(1 / 3);
        expect(emptyPools).toEqual([]);
    });

    it('adds overlapping slot contributions and reports empty pools', () => {
        const slots = [
            { label: 'A', count: 1, pool: [{ expression: 'r', weight: 1 }] },
            { label: 'B', count: 1, pool: [
                { expression: 'r', weight: 1 }, { expression: 'x', weight: 5 }
            ] }
        ];
        const { rates, emptyPools } = packRates(slots, cards, filter);
        expect(rateOf(rates, 'R1')).toBe(2);
        expect(emptyPools.map(({ slot, entry }) => [slot.label, entry.expression]))
            .toEqual([['B', 'x']]);
    });

    it('treats failing expressions as empty pools without affecting others', () => {
        const failing = (pool, expression) => {
            if (expression === 'bad') throw new Error('Invalid search');
            return filter(pool, expression);
        };
        const slots = [{ count: 1, pool: [
            { expression: 'bad', weight: 1 }, { expression: 'm', weight: 1 }
        ] }];
        const { rates, emptyPools } = packRates(slots, cards, failing);
        expect(rateOf(rates, 'M1')).toBe(1);
        expect(emptyPools.length).toBe(1);
    });
});

describe('Pack statistics', () => {
    const project = {
        cards,
        pack: [{ count: 2, pool: [{ expression: 'c', weight: 1 }] }]
    };

    function prepare(packs = 1) {
        const registry = new StatisticsRegistry();
        registry.packEligible = card => !card.token;
        registry.registerDimension('rarity', {
            label: 'Rarity', values: card => [card.rarity]
        });
        return {
            registry, ...prepareStatisticsRecords(registry, project, filter, packs)
        };
    }

    it('keeps generator rates while excluding ineligible records', () => {
        const { records } = prepare();
        expect(records.map(record => record.packRate))
            .toEqual([2 / 3, 2 / 3, 0, 0, null]);
    });

    it('sums expected copies for the selected number of packs', () => {
        const query = { rows: 'rarity', columns: 'pack-presence', measure: 'as-fan' };
        const perPack = prepare();
        const result = queryStatistics(perPack.records, perPack.registry, query);
        expect(result.total).toBeCloseTo(4 / 3);
        expect(result.cardCount).toBe(4);
        const sealed = prepare(6);
        expect(queryStatistics(sealed.records, sealed.registry, query).total)
            .toBeCloseTo(8);
        expect(sealed.records[0].packRate).toBeCloseTo(2 / 3);
    });

    it('describes per-card frequency as one in some number of packs', () => {
        const { registry, records } = prepare();
        const result = queryStatistics(records, registry, {
            rows: 'rarity', columns: 'pack-presence', measure: 'pack-odds',
            filters: ['in-packs']
        });
        expect(result.formatValue(result.total)).toBe('1 in 1.5');
    });

    it('estimates the chance of at least one matching card per draw', () => {
        const query = {
            rows: 'rarity', columns: 'pack-presence', measure: 'pack-chance',
            filters: ['in-packs']
        };
        const perPack = prepare();
        const result = queryStatistics(perPack.records, perPack.registry, query);
        expect(result.total).toBeCloseTo(1 - (1 / 3) ** 2);
        const sealed = prepare(3);
        expect(queryStatistics(sealed.records, sealed.registry, query).total)
            .toBeCloseTo(1 - (1 / 3) ** 6);
    });

    it('separates cards in no pack slot from ineligible cards', () => {
        const { registry, records } = prepare();
        const result = queryStatistics(records, registry, {
            rows: 'rarity', columns: 'pack-presence'
        });
        expect(result.columnTotals).toEqual([2, 2]);
    });
});
