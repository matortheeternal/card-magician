const NEEDS_QUOTING = /[",\r\n]/;
const MULTI_VALUE_SEPARATOR = ';';

function escapeCsvCell(value) {
    if (value === null || value === undefined) return '';
    const text = String(value);
    if (!NEEDS_QUOTING.test(text)) return text;
    return `"${text.replaceAll('"', '""')}"`;
}

function formatRow(cells) {
    return cells.map(escapeCsvCell).join(',');
}

function buildHeaders(schema) {
    return [
        'id',
        'name',
        'included',
        'packEligible',
        ...schema.dimensions.map(dimension => `dimension:${dimension.id}`),
        ...schema.fields.map(field => `field:${field.id}`),
        ...schema.filters.map(filter => `filter:${filter.id}`)
    ];
}

function formatDimensionValue(values) {
    if (!values?.length) return '';
    return values.join(MULTI_VALUE_SEPARATOR);
}

function buildCardRow(card, schema) {
    return [
        card.id ?? '',
        card.name ?? '',
        card.included,
        card.packEligible,
        ...schema.dimensions.map(dimension => {
            return formatDimensionValue(card.dimensions[dimension.id]);
        }),
        ...schema.fields.map(field => card.fields[field.id] ?? ''),
        ...schema.filters.map(filter => card.filters[filter.id])
    ];
}

export function formatStatisticsCsv(dataset) {
    const rows = [
        formatRow(buildHeaders(dataset.schema)),
        ...dataset.cards.map(card => formatRow(buildCardRow(card, dataset.schema)))
    ];
    return `${rows.join('\n')}\n`;
}
