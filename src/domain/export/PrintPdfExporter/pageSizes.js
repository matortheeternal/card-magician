const L = localize('print-pdf-exporter');

const pageSizes = [{
    id: 'letter',
    get name() { return L`Letter`; },
    width: 215.9,
    height: 279.4
}, {
    id: 'a4',
    get name() { return L`A4`; },
    width: 210,
    height: 297
}];

export function findPageSize(id) {
    return pageSizes.find(pageSize => pageSize.id === id) ?? pageSizes[0];
}

export function pageSizeOptions() {
    return pageSizes.map(({ id, name }) => ({ id, name }));
}
