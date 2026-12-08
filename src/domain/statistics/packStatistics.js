const L = localize('statistics');
const decimal = new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 2, maximumFractionDigits: 2
});
const percentage = new Intl.NumberFormat(undefined, {
    style: 'percent', maximumFractionDigits: 1
});
const PACK_SCALES = [
    { id: 'as-fan', packs: 1, label: () => L`Per pack` },
    { id: 'as-fan-3-packs', packs: 3, label: () => L`Per 3 packs` },
    { id: 'as-fan-sealed', packs: 6, label: () => L`Per sealed pool (6 packs)` }
];

function sum(values) {
    return values.reduce((total, value) => total + value, 0);
}

function average(values) {
    if (!values.length) return null;
    return sum(values) / values.length;
}

function formatDecimal(value) {
    if (value === null) return '—';
    return decimal.format(value);
}

function formatPercentage(value) {
    if (value === null) return '—';
    return percentage.format(value);
}

function describePackOdds(value) {
    if (!value) return formatPercentage(value);
    return L`${formatPercentage(value)} per pack (1 in ${formatDecimal(1 / value)})`;
}

function registerScaleMeasure(registry, { id, packs, label }) {
    registry.registerMeasure(id, {
        label: label(), field: 'pack-rate', additive: true,
        reduce: values => sum(values) * packs,
        format: formatDecimal,
        describe: value => L`${formatDecimal(value)} copies`
    });
}

function packPresence(record) {
    if (record.packRate === null) return [];
    return [record.packRate > 0 ? 'in-packs' : 'missing'];
}

export function registerPackStatistics(registry) {
    registry.registerField('pack-rate', {
        label: L`Copies per pack`, value: record => record.packRate
    });
    for (const scale of PACK_SCALES) registerScaleMeasure(registry, scale);
    registry.registerMeasure('pack-odds', {
        label: L`Chance per card`, field: 'pack-rate', reduce: average,
        format: formatPercentage, describe: describePackOdds
    });
    registry.registerFilter('in-packs', {
        label: L`Cards in packs`, test: record => record.packRate > 0
    });
    registry.registerDimension('pack-presence', {
        label: L`Pack slots`, values: packPresence,
        categories: [
            { id: 'in-packs', label: L`In a pack slot` },
            { id: 'missing', label: L`In no pack slot` }
        ]
    });
}
