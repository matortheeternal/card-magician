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
});
