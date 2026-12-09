import { requireStatisticsDefinition } from './statisticsQuery.js';

const L = localize('statistics');

function getMeasureField(registry, measure) {
    if (!measure.field) return null;
    return requireStatisticsDefinition(registry.fields, measure.field, 'field');
}

function measureValues(group, field) {
    if (!field) return group;
    return group.map(record => field.value(record))
        .filter(value => typeof value === 'number' && Number.isFinite(value));
}

function createReducer(registry, measure) {
    const field = getMeasureField(registry, measure);
    return (group, scope) => {
        const value = measure.reduce(measureValues(group, field), scope);
        if (value !== null && (typeof value !== 'number' || !Number.isFinite(value)))
            throw new Error(L`Measure ${measure.id} returned a non-finite value`);
        return value;
    };
}

function reduceCells(groups, reduce) {
    return groups.cells.map((cells, row) => (
        cells.map(cell => reduce(cell, groups.rows[row]))
    ));
}

export function aggregateStatistics(groups, registry, measure) {
    const reduce = createReducer(registry, measure);
    return {
        cells: reduceCells(groups, reduce),
        rowTotals: groups.rows.map(row => reduce(row, row)),
        columnTotals: groups.columns.map(column => reduce(column, groups.included)),
        total: reduce(groups.included, groups.included)
    };
}
