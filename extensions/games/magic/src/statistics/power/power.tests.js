import { useGame } from '../../../../../../src/shared/testing/gameFixture.js';
import {
    queryStatistics
} from '../../../../../../src/domain/statistics/queryStatistics.js';
import {
    resolveChartDefinition
} from '../../../../../../src/domain/statistics/chartDefinition.js';
import '../../../../../../src/ui/components/chart/renderers/builtins.js';
import CardPower from './CardPower.js';
import PowerCurve from './PowerCurve.js';
import { describeFactors } from './estimateFactors.js';
import { archetypePairs } from './archetypePairs.js';
import reports from './powerReports.json';
import { formatSpeedScore, speedScore } from './speedScore.js';

describe('Magic power statistics', () => {
    useGame('magic');

    function creature(name, manaCost, power, toughness, rulesText = '', other = {}) {
        return {
            name, manaCost, power, toughness, rulesText,
            superType: 'Creature', subType: 'Beast', rarity: 'common', ...other
        };
    }

    const bear = creature('Bear', '{1}{G}', '2', '2');
    const angel = creature('Angel', '{3}{W}{W}', '4', '4', 'Flying, vigilance',
                           { rarity: 'uncommon' });
    const elf = creature('Elf', '{G}', '1', '1', '{T}: Add {G}.');
    const giant = creature('Giant', '{1}{G}', '6', '6');

    function makeCard(front, other = {}) {
        return new activeGame.Card({ front, tags: [], ...other });
    }

    function points(front, other) {
        return new CardPower(makeCard(front, other), activeGame).creaturePoints;
    }

    function context(fronts) {
        const project = new activeGame.Project();
        project.cards = fronts.map(front => makeCard(front));
        const registry = activeGame.statistics;
        const filter = (cards, query) => activeGame.filter(cards, query);
        const prepared = registry.preparePackRecords(project, filter);
        const { records } = registry.scalePackRecords(prepared, 1);
        const curve = new PowerCurve(records);
        const annotated = records.map(record => curve.annotate(record));
        return { registry, project, records: annotated };
    }

    function query(scope, id, view) {
        const resolved = resolveChartDefinition(scope.registry, reports[id], { view });
        return queryStatistics(scope.records, scope.registry, resolved.query);
    }

    it('scores vanilla and keyword creatures like Distraction Makers', () => {
        expect(points(bear).total).toBe(4);
        const angelPoints = points(angel);
        expect(angelPoints.total).toBe(11);
        expect(angelPoints.lines).toEqual([
            'Power +4', 'Toughness +4', 'Power 4 or more +1', 'Abilities +2'
        ]);
    });

    it('scores Vehicles with a penalty equal to their crew cost', () => {
        const skiff = {
            name: 'Sky Skiff', manaCost: '{2}', power: '2', toughness: '3',
            superType: 'Artifact', subType: 'Vehicle', rarity: 'common',
            rulesText: 'Flying\nCrew 1'
        };
        const skiffPoints = points(skiff);
        expect(skiffPoints.total).toBe(5);
        expect(skiffPoints.lines).toEqual([
            'Power +2', 'Toughness +3', 'Abilities +1', 'Crew -1'
        ]);
    });

    it('scores mana production and repeatable abilities', () => {
        expect(points(elf).lines).toEqual([
            'Power +1', 'Toughness +1', 'Abilities +1', 'Mana produced +1',
            'Repeatable abilities +1'
        ]);
    });

    it('does not score noncreature cards', () => {
        const spell = { name: 'Shock', superType: 'Instant', rulesText: 'Draw a card.' };
        expect(points(spell)).toBeNull();
    });

    it('scores double-faced cards by their front face only', () => {
        const spell = { name: 'Ritual', superType: 'Sorcery', rulesText: 'Draw a card.' };
        expect(points(spell, { back: bear })).toBeNull();
        expect(points(bear, { back: giant }).total).toBe(4);
    });

    it('scores the creature of an adventure card', () => {
        const adventure = {
            name: 'Trip', superType: 'Sorcery', rulesText: 'Draw a card.'
        };
        expect(points({ ...bear, adventure }).total).toBe(4);
    });

    it('measures creatures against the median of their mana value', () => {
        const scope = context([bear, { ...bear, name: 'Bear 2' }, giant]);
        const gaps = scope.records.map(record => record.pointsAboveCurve);
        expect(gaps).toEqual([0, 0, 10]);
        const result = query(scope, 'power-outliers');
        expect(result.rows.map(row => row.label)).toEqual(['Giant (mana value 2)']);
        expect(result.cells[0][0]).toBe(10);
    });

    it('lists the weakest rated cards first in the weakest view', () => {
        const scope = context([bear, angel, elf]);
        const result = query(scope, 'strongest-cards', 'weakest');
        const values = result.cells.map(([value]) => value);
        expect(values).toEqual([...values].sort((a, b) => a - b));
        expect(result.rows[0].label).not.toContain('(');
    });

    it('reports how many cards have fully recognized rules text', () => {
        const unknown = creature('Odd', '{G}', '1', '1', 'Frobnicate the zorbles.');
        const result = query(context([bear, unknown]), 'rules-recognition');
        const columns = result.columns.map(column => column.id);
        expect(columns).toEqual(['recognized', 'partial']);
        expect(result.cells[0]).toEqual([1, 1]);
    });

    it('assigns cards to the color pairs that can play them', () => {
        expect(archetypePairs({ colorCombination: 'w' }))
            .toEqual(['wu', 'wg', 'wb', 'wr']);
        expect(archetypePairs({ colorCombination: 'ub' })).toEqual(['ub']);
        expect(archetypePairs({ colorCombination: 'wub' })).toEqual([]);
        expect(archetypePairs({ colorCombination: 'c' })).toEqual([]);
    });

    it('describes estimate factors in plain words and hides internal ones', () => {
        const factors = [
            { feature: 'keyword:flying', contribution: 0.68 },
            { feature: 'kind:SpellAbility', contribution: 0.5 },
            { feature: 'stat:statsPerMana', contribution: -0.21 }
        ];
        expect(describeFactors(factors)).toEqual(['Flying +0.7', 'Stats per mana -0.2']);
    });

    it('keeps creature power numeric alongside the power analysis', () => {
        const scope = context([bear, angel]);
        expect(scope.records.map(record => record.power)).toEqual([2, 4]);
        const data = queryStatistics(scope.records, scope.registry, {
            rows: 'power', columns: 'toughness'
        });
        expect(data.rows.map(row => row.id)).toEqual([2, 4]);
    });

    it('names deck speed scores from aggressive to controlling', () => {
        expect(speedScore(-0.19)).toBeCloseTo(-19);
        expect(formatSpeedScore(-19)).toBe('Very aggressive (-19)');
        expect(formatSpeedScore(-8)).toBe('Aggressive (-8)');
        expect(formatSpeedScore(3)).toBe('Midrange (+3)');
        expect(formatSpeedScore(7)).toBe('Controlling (+7)');
        expect(formatSpeedScore(19)).toBe('Very controlling (+19)');
    });
});
