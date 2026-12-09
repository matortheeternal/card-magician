import { useGame } from '../../../../../../src/shared/testing/gameFixture.js';
import {
    queryStatistics
} from '../../../../../../src/domain/statistics/queryStatistics.js';
import {
    resolveChartDefinition
} from '../../../../../../src/domain/statistics/chartDefinition.js';
import '../../../../../../src/ui/components/chart/renderers/builtins.js';
import CanonSet from '../../domain/canonSets/CanonSet.js';
import SetComparison from './SetComparison.js';
import reports from './compareReports.json';

describe('Magic set comparison statistics', () => {
    useGame('magic');

    const murder = {
        front: {
            name: 'Murder', manaCost: '{1}{B}{B}', superType: 'Instant',
            rulesText: 'Destroy target creature.', rarity: 'common'
        }
    };
    const bear = {
        front: {
            name: 'Bear', manaCost: '{1}{G}', superType: 'Creature', subType: 'Bear',
            power: '2', toughness: '2', rarity: 'common'
        }
    };

    function projectContext(packs) {
        const project = new activeGame.Project();
        project.cards = [
            new activeGame.Card({ ...bear, tags: [] }),
            new activeGame.Card({
                front: { name: 'Tagged', superType: 'Instant', rarity: 'common' },
                tags: ['removal-creature', 'removal-destroy']
            })
        ];
        project.pack = [
            { label: 'Commons', count: 2, pool: [{ expression: 'r=c', weight: 1 }] }
        ];
        const registry = activeGame.statistics;
        const filter = (cards, query) => activeGame.filter(cards, query);
        const prepared = registry.preparePackRecords(project, filter);
        return { registry, project, ...registry.scalePackRecords(prepared, packs) };
    }

    function compare(packs = 1) {
        const canonSet = new CanonSet(
            { code: 'tst', name: 'Test Set' }, [murder, bear], activeGame
        );
        return new SetComparison(canonSet, activeGame).context(projectContext(packs));
    }

    function query(context, id, view) {
        const resolved = resolveChartDefinition(context.registry, reports[id], { view });
        return queryStatistics(context.records, context.registry, resolved.query);
    }

    function cell(result, row, column) {
        const rowIndex = result.rows.findIndex(category => category.id === row);
        const columnIndex = result.columns.findIndex(category => category.id === column);
        return result.cells[rowIndex][columnIndex];
    }

    it('shows both sets as series labeled with the canon set name', () => {
        const result = query(compare(), 'compare-colors');
        expect(result.rows.map(row => row.label)).toEqual(['Your set', 'Test Set']);
        expect(cell(result, 'project', 'g')).toBeCloseTo(0.5);
        expect(cell(result, 'canon', 'b')).toBeCloseTo(0.5);
        expect(result.rowTotals).toEqual([1, 1]);
    });

    it('finds removal in both sets from tag suggestions', () => {
        const result = query(compare(), 'compare-removal', 'all');
        expect(result.rows.map(row => row.id)).toEqual(['project', 'canon']);
        expect(cell(result, 'project', 'destroy')).toBe(0);
        expect(cell(result, 'canon', 'destroy')).toBeCloseTo(5);
    });

    it('scales both sets to the pack count of the project context', () => {
        const result = query(compare(3), 'compare-card-types');
        expect(cell(result, 'canon', 'Creature')).toBeCloseTo(15);
        expect(cell(result, 'project', 'Creature')).toBeCloseTo(3);
    });

    it('compares creature power curves across both sets', () => {
        const context = compare();
        const all = query(context, 'compare-power-curve');
        expect(all.rows.map(row => row.id)).toEqual(['project', 'canon']);
        expect(cell(all, 'project', 2)).toBe(4);
        expect(cell(all, 'canon', 2)).toBe(4);

        const commons = query(context, 'compare-power-curve', 'commons');
        expect(cell(commons, 'project', 2)).toBe(4);
        expect(cell(commons, 'canon', 2)).toBe(4);
    });

    it('compares estimated win rate by rarity across both sets', () => {
        const result = query(compare(), 'compare-win-rate');
        expect(result.rows.map(row => row.id)).toEqual(['project', 'canon']);
        expect(result.columns.map(column => column.id)).not.toContain('special');
        expect(cell(result, 'project', 'common')).toEqual(jasmine.any(Number));
        expect(cell(result, 'canon', 'common')).toEqual(jasmine.any(Number));
    });

    it('compares archetype speed across both sets with compact axis numbers', () => {
        const result = query(compare(), 'compare-archetype-speed');
        expect(result.rows.map(row => row.id)).toEqual(['project', 'canon']);
        expect(cell(result, 'project', 'rg')).toEqual(jasmine.any(Number));
        expect(cell(result, 'canon', 'bg')).toEqual(jasmine.any(Number));
        expect(result.formatValue(-12)).toBe('-12');
        expect(result.describeValue(-12)).toContain('Aggressive');
    });

    it('flags creature outliers relative to the canon power curve', () => {
        const giant = {
            front: {
                name: 'Giant', manaCost: '{1}{G}', superType: 'Creature',
                subType: 'Giant', power: '6', toughness: '6', rarity: 'rare'
            }
        };
        const project = new activeGame.Project();
        project.cards = [
            new activeGame.Card({ ...bear, tags: [] }),
            new activeGame.Card({ ...giant, tags: [] })
        ];
        const registry = activeGame.statistics;
        const filter = (cards, queryText) => activeGame.filter(cards, queryText);
        const prepared = registry.preparePackRecords(project, filter);
        const scope = { registry, project, ...registry.scalePackRecords(prepared, 1) };
        const canonSet = new CanonSet(
            { code: 'tst', name: 'Test Set' }, [murder, bear], activeGame
        );
        const context = new SetComparison(canonSet, activeGame).context(scope);

        const all = query(context, 'compare-creature-outliers');
        expect(all.getRecords({ row: 'project', column: 2 }).map(r => r.name))
            .toEqual(['Giant']);
        expect(all.getRecords({ row: 'canon', column: 2 })).toEqual([]);

        const commons = query(context, 'compare-creature-outliers', 'commons');
        expect(commons.cardCount).toBe(0);
    });

    it('flags win-rate outliers relative to the canon rarity median', () => {
        const bomb = {
            front: {
                name: 'Common Bomb', manaCost: '{1}{G}', superType: 'Creature',
                subType: 'Dragon', power: '6', toughness: '6',
                rulesText: 'Flying, lifelink\nWhen Common Bomb enters, draw two cards.',
                rarity: 'common'
            }
        };
        const project = new activeGame.Project();
        project.cards = [
            new activeGame.Card({ ...bear, tags: [] }),
            new activeGame.Card({ ...bomb, tags: [] })
        ];
        const registry = activeGame.statistics;
        const filter = (cards, queryText) => activeGame.filter(cards, queryText);
        const prepared = registry.preparePackRecords(project, filter);
        const scope = { registry, project, ...registry.scalePackRecords(prepared, 1) };
        const canonSet = new CanonSet(
            { code: 'tst', name: 'Test Set' }, [bear, bear], activeGame
        );
        const context = new SetComparison(canonSet, activeGame).context(scope);

        const outliers = query(context, 'compare-win-rate-outliers');
        expect(outliers.getRecords({ row: 'project', column: 'common' })
            .map(r => r.name)).toEqual(['Common Bomb']);
        expect(outliers.getRecords({ row: 'canon', column: 'common' })).toEqual([]);

        const all = query(context, 'compare-win-rate-outliers', 'all');
        expect(all.getRecords({ row: 'project', column: 'common' }).length).toBe(2);
    });
});
