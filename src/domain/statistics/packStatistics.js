import { chanceOfAny } from './packChance.js';

const L = localize('statistics');
const decimal = new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 2, maximumFractionDigits: 2
});
const packCount = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const percentage = new Intl.NumberFormat(undefined, {
    style: 'percent', maximumFractionDigits: 1
});

export const PACK_SCALES = [
    { packs: 1, label: () => L`Per pack` },
    { packs: 3, label: () => L`Per 3 packs` },
    { packs: 6, label: () => L`Per sealed pool (6 packs)` },
    { packs: 24, label: () => L`Per 8-person draft (24 packs)` }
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

function formatPackOdds(value) {
    if (!value) return '—';
    return L`1 in ${packCount.format(1 / value)}`;
}

function describePackOdds(value) {
    if (!value) return '—';
    return L`${percentage.format(value)} of packs (1 in ${packCount.format(1 / value)})`;
}

function formatChance(value) {
    if (value === null) return '—';
    return percentage.format(value);
}

function packPresence(record) {
    if (record.packRate === null) return [];
    return [record.packRate > 0 ? 'in-packs' : 'missing'];
}

export function registerPackStatistics(registry) {
    registry.registerField('pack-rate', {
        label: L`Copies per pack`, value: record => record.packRate
    });
    registry.registerField('expected-copies', {
        label: L`Expected copies`, value: record => record.expectedCopies
    });
    registry.registerMeasure('as-fan', {
        label: L`Expected copies`, field: 'expected-copies', additive: true,
        reduce: sum, format: formatDecimal,
        describe: value => L`${formatDecimal(value)} copies`
    });
    registry.registerMeasure('pack-odds', {
        label: L`Each card`, field: 'pack-rate', reduce: average,
        format: formatPackOdds, describe: describePackOdds
    });
    registry.registerMeasure('pack-chance', {
        label: L`Chance of at least one`, reduce: chanceOfAny,
        format: formatChance, describe: value => L`${formatChance(value)} chance`
    });
    registry.registerFilter('in-packs', {
        label: L`Cards in packs`, test: record => record.packRate > 0
    });
    registry.registerDimension('pack-presence', {
        label: L`Pack slots`, values: packPresence,
        categories: [
            { id: 'in-packs', label: L`In packs` },
            { id: 'missing', label: L`In no pack slot` }
        ]
    });
}
