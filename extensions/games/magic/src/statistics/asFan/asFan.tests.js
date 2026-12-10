import { symbolRegistry } from 'mana-scribe';
import { useGame } from '../../../../../../src/shared/testing/gameFixture.js';
import {
    prepareStatisticsRecords
} from '../../../../../../src/domain/statistics/prepareStatisticsRecords.js';
import {
    queryStatistics
} from '../../../../../../src/domain/statistics/queryStatistics.js';
import {
    resolveChartDefinition
} from '../../../../../../src/domain/statistics/chartDefinition.js';
import '../../../../../../src/ui/components/chart/renderers/builtins.js';
import reports from './asFanReports.json';
import { colorPairsWithin } from './colorPairs.js';
import { fixingColors } from './fixing.js';
import { isRemoval, removalMethods, removalTargets } from './removal.js';

describe('Magic as-fan classification', () => {
    it('classifies removal by reach and method', () => {
        const tags = new Set(['removal-creature', 'burn-creature', 'removal-fight']);
        expect(isRemoval(tags)).toBeTrue();
        expect(removalTargets(tags)).toEqual(['creature']);
        expect(removalMethods(tags)).toEqual(['damage', 'fight']);
        const enchantmentRemoval = new Set(['removal-enchantment']);
        expect(isRemoval(enchantmentRemoval)).toBeTrue();
        expect(removalTargets(enchantmentRemoval)).toEqual(['enchantment']);
        const nonland = new Set([
            'removal-nonland', 'removal-creature', 'removal-artifact',
            'removal-enchantment', 'removal-planeswalker'
        ]);
        expect(removalTargets(nonland))
            .toEqual(['creature', 'artifact', 'enchantment', 'planeswalker']);
    });

    it('detects fixing from produced colors and any-color tags', () => {
        expect(fixingColors(['W', 'U', 'C'], new Set())).toEqual(['w', 'u']);
        expect(fixingColors(['G', 'C'], new Set())).toEqual([]);
        expect(fixingColors([], new Set(['tutor-land-basic'])))
            .toEqual([...'wubrg']);
    });

    it('finds every color pair within a color set', () => {
        expect(colorPairsWithin('wub')).toEqual(['wu', 'ub', 'wb']);
        expect(colorPairsWithin('g')).toEqual([]);
    });

    it('extends color pairs and fixing to custom colors', () => {
        symbolRegistry.addColor({ id: 'O', name: 'Orange' });
        try {
            expect(colorPairsWithin('wuo')).toEqual(['wu', 'wo', 'uo']);
            expect(fixingColors(['R', 'O'], new Set())).toEqual(['r', 'o']);
        } finally {
            symbolRegistry.remove('O');
        }
    });
});

describe('Magic as-fan statistics', () => {
    useGame('magic');

    function makeCard(front, tags = []) {
        return new activeGame.Card({ front: { rarity: 'common', ...front }, tags });
    }

    function prepareRecords(project) {
        const registry = activeGame.statistics;
        const filter = (cards, query) => activeGame.filter(cards, query);
        return { registry, ...prepareStatisticsRecords(registry, project, filter) };
    }

    function prepareProject() {
        const project = new activeGame.Project();
        project.cards = [
            makeCard({ name: 'Murder', manaCost: '1BB', superType: 'Instant' },
                     ['removal-creature', 'removal-destroy']),
            makeCard({ name: 'Bear', manaCost: '1G', superType: 'Legendary Creature',
                subType: 'Bear', power: '2', toughness: '2' }),
            makeCard({ name: 'Charm', manaCost: 'WU', superType: 'Instant',
                rarity: 'uncommon' }),
            makeCard({ name: 'Dual', superType: 'Land',
                rulesText: '{T}: Add {W} or {U}.' }),
            makeCard({ name: 'Bear Token', superType: 'Token Creature',
                subType: 'Bear', power: '2', toughness: '2' })
        ];
        project.pack = [
            { label: 'Commons', count: 4, pool: [{ expression: 'r=c', weight: 1 }] },
            { label: 'Uncommons', count: 1, pool: [{ expression: 'r=u', weight: 1 }] },
            { label: 'Mythics', count: 1, pool: [{ expression: 'r=m', weight: 1 }] }
        ];
        return prepareRecords(project);
    }

    function query(registry, records, id, view) {
        const resolved = resolveChartDefinition(registry, reports[id], { view });
        return queryStatistics(records, registry, resolved.query);
    }

    it('excludes tokens from pack totals without renormalizing slots', () => {
        const { registry, records, emptyPools } = prepareProject();
        const token = records.find(record => record.name === 'Bear Token');
        expect(token.packRate).toBeNull();
        expect(records.find(record => record.name === 'Bear').packRate).toBe(1);
        expect(emptyPools.map(pool => pool.slot.label)).toEqual(['Mythics']);
        const share = query(registry, records, 'removal-rate');
        expect(share.total).toBeCloseTo(4);
        expect(share.columnTotals[0]).toBeCloseTo(1);
    });

    it('compares gold demand with fixing for each color pair', () => {
        const { registry, records } = prepareProject();
        const result = query(registry, records, 'fixing-demand');
        const pair = result.columns.findIndex(column => column.id === 'wu');
        expect(result.rows.map(row => row.id)).toEqual(['gold', 'fixing']);
        expect(result.cells[0][pair]).toBeCloseTo(1);
        expect(result.cells[1][pair]).toBeCloseTo(1);
    });

    it('rates creatures among nonland cards and legendaries among all cards', () => {
        const { registry, records } = prepareProject();
        const creatures = query(registry, records, 'creature-rate');
        expect(creatures.total).toBeCloseTo(3);
        expect(creatures.columnTotals[0]).toBeCloseTo(1);
        const legendaries = query(registry, records, 'legendary-rate');
        expect(legendaries.total).toBeCloseTo(4);
        expect(legendaries.columnTotals[0]).toBeCloseTo(1);
    });

    it('reports the chance that a pack contains each highlighted kind of card', () => {
        const { registry, records } = prepareProject();
        const result = query(registry, records, 'pack-chance');
        const chances = Object.fromEntries(result.rows.map((row, index) =>
            [row.id, result.rowTotals[index]]));
        expect(chances.removal).toBeCloseTo(1 - (3 / 4) ** 4);
        expect(chances.fixing).toBeCloseTo(1 - (3 / 4) ** 4);
        expect(chances.legendary).toBeCloseTo(1 - (3 / 4) ** 4);
    });

    it('counts creature subtypes in packs without tokens', () => {
        const { registry, records } = prepareProject();
        const result = query(registry, records, 'creature-type-as-fan');
        expect(result.rows.map(row => row.id)).toEqual(['Bear']);
        expect(result.total).toBeCloseTo(1);
    });

    it('lists only the card types that appear in packs', () => {
        const { registry, records } = prepareProject();
        const result = query(registry, records, 'card-type-as-fan');
        expect(result.rows.map(row => row.id).sort())
            .toEqual(['Creature', 'Instant', 'Land']);
    });

    it('counts ability words, keyword actions, and tokens as set mechanics', () => {
        const project = new activeGame.Project();
        project.customAbilityWords = [{ name: 'Trailblaze' }];
        project.customKeywordActions = [{ name: 'archive', reminder: '' }];
        project.customTokens = [{ name: 'Ichor', reminder: '' }];
        project.cards = [
            makeCard({ name: 'Scout', superType: 'Creature', subType: 'Human',
                rulesText: 'Trailblaze — Whenever ~ attacks, draw a card.' }),
            makeCard({ name: 'Study', superType: 'Sorcery',
                rulesText: 'Archive target card. Create an Ichor token.' })
        ];
        const { records } = prepareRecords(project);
        const mechanics = records.map(record => record.setMechanics);
        expect(mechanics).toEqual([['Trailblaze'], ['archive', 'Ichor']]);
    });

    it('resolves every report and view', () => {
        const { registry, records } = prepareProject();
        const cases = Object.entries(reports).flatMap(([id, report]) => (
            (report.views ?? [{}]).map(view => [id, view.id])
        ));
        for (const [id, view] of cases) {
            expect(() => query(registry, records, id, view))
                .withContext(id).not.toThrow();
        }
    });
});
