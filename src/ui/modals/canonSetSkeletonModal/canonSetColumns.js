const L = localize('canon-set-skeleton-modal');

function compareNullableNumbers(a, b) {
    if (a === b) return 0;
    if (a === null || a === undefined) return 1;
    if (b === null || b === undefined) return -1;
    return a - b;
}

function formatStat(value) {
    return value === null || value === undefined ? '—' : String(value);
}

function statColumn(id, label, title, width = '48px') {
    return {
        id,
        label,
        title,
        width,
        data: set => set.stats?.[id] ?? null,
        format: formatStat,
        compare: (a, b) => compareNullableNumbers(a.data[id], b.data[id])
    };
}

export function buildCanonSetColumns() {
    return [
        {
            id: 'name',
            label: L`Set`,
            width: '210px',
            data: set => set.name || ''
        },
        {
            id: 'code',
            label: L`Code`,
            width: '64px',
            data: set => (set.code || '').toUpperCase()
        },
        {
            id: 'releasedAt',
            label: L`Released`,
            width: '96px',
            sort: { direction: 'desc', priority: 1 },
            data: set => set.releasedAt || ''
        },
        statColumn('total', L`Total`, L`Total booster cards`, '64px'),
        statColumn('w', 'W', L`White`),
        statColumn('u', 'U', L`Blue`),
        statColumn('b', 'B', L`Black`),
        statColumn('r', 'R', L`Red`),
        statColumn('g', 'G', L`Green`),
        statColumn('c', 'C', L`Colorless`),
        statColumn('m', 'M', L`Multicolor`),
        statColumn('l', 'L', L`Lands`)
    ];
}
