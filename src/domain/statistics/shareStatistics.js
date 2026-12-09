const L = localize('statistics');
const percentage = new Intl.NumberFormat(undefined, {
    style: 'percent', maximumFractionDigits: 1
});

function share(records, scope) {
    if (!scope.length) return null;
    return records.length / scope.length;
}

function formatShare(value) {
    if (value === null) return '—';
    return percentage.format(value);
}

export function registerShareStatistics(registry) {
    registry.registerMeasure('row-share', {
        label: L`Share of cards`, reduce: share, format: formatShare,
        describe: value => L`${formatShare(value)} of cards`
    });
}
