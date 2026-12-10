function defaultVisibility(column) {
    return !column.hiddenByDefault;
}

export function arrangeColumns(columns, layout) {
    const remaining = new Map(columns.map(column => [column.id, column]));
    const arrangement = [];
    for (const { id, visible } of layout) {
        const column = remaining.get(id);
        if (!column) continue;
        remaining.delete(id);
        arrangement.push({ column, visible });
    }
    for (const column of remaining.values())
        arrangement.push({ column, visible: defaultVisibility(column) });
    return arrangement;
}

export function getVisibleColumns(arrangement) {
    return arrangement.filter(entry => entry.visible).map(entry => entry.column);
}
