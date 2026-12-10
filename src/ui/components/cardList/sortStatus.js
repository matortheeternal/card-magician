function describeColumnSort(column) {
    const arrow = column.sort.direction === 'asc' ? '↑' : '↓';
    return `${column.label} ${arrow}`;
}

export function describeSort(columns) {
    const sorted = columns
        .filter(column => Boolean(column.sort))
        .sort((a, b) => a.sort.priority - b.sort.priority);
    if (!sorted.length) return '';
    return `, sorted by ${sorted.map(describeColumnSort).join(', ')}`;
}
