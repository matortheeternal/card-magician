import DimensionData from '../../statistics/DimensionData.js';
import { prepareStatisticsRecords } from '../../statistics/prepareStatisticsRecords.js';

export const STATISTICS_EXPORT_VERSION = 1;

function cardName(card, record) {
    return card?.name ?? record?.name ?? '';
}

function buildDimensionEntries(registry, records) {
    const entries = [];
    for (const [id, dimension] of registry.dimensions) {
        const data = new DimensionData(dimension, records);
        entries.push({ id, label: dimension.label, data });
    }
    return entries;
}

function buildCategory({ id, label }) {
    return { id, label };
}

function buildSchema(dimensionEntries, registry) {
    return {
        dimensions: dimensionEntries.map(({ id, label, data }) => ({
            id,
            label,
            categories: data.categories.map(buildCategory)
        })),
        fields: [...registry.fields.entries()].map(([id, field]) => ({
            id,
            label: field.label
        })),
        filters: [...registry.filters.entries()].map(([id, filter]) => ({
            id,
            label: filter.label ?? id
        }))
    };
}

function cardDimensions(dimensionEntries, index) {
    const values = {};
    for (const { id, data } of dimensionEntries) {
        values[id] = data.memberships[index].map(categoryIndex => {
            return data.categories[categoryIndex].id;
        });
    }
    return values;
}

function cardFields(registry, record) {
    const values = {};
    for (const [id, field] of registry.fields) {
        const value = field.value(record);
        values[id] = Number.isFinite(value) ? value : null;
    }
    return values;
}

function cardFilters(registry, record) {
    const values = {};
    for (const [id, filter] of registry.filters)
        values[id] = Boolean(filter.test(record));
    return values;
}

function cardExplanations(registry, record) {
    const explanations = {};
    for (const [id, field] of registry.fields) {
        if (typeof field.explain !== 'function') continue;
        const explanation = field.explain(record);
        if (!explanation?.lines?.length) continue;
        explanations[id] = [...explanation.lines];
    }
    return explanations;
}

function buildCardEntry(record, index, dimensionEntries, registry) {
    const card = registry.cardForRecord(record);
    return {
        id: card?.baseName ?? null,
        name: cardName(card, record),
        included: Boolean(registry.include(record)),
        packEligible: Boolean(registry.packEligible(record)),
        dimensions: cardDimensions(dimensionEntries, index),
        fields: cardFields(registry, record),
        filters: cardFilters(registry, record),
        explanations: cardExplanations(registry, record)
    };
}

export function buildStatisticsDataset(registry, project, filter, packs = 1) {
    const { records } = prepareStatisticsRecords(registry, project, filter, packs);
    const dimensionEntries = buildDimensionEntries(registry, records);
    return {
        version: STATISTICS_EXPORT_VERSION,
        project: {
            name: project?.name ?? '',
            game: project?.game ?? ''
        },
        packs,
        cardCount: records.length,
        schema: buildSchema(dimensionEntries, registry),
        cards: records.map((record, index) => {
            return buildCardEntry(record, index, dimensionEntries, registry);
        })
    };
}
