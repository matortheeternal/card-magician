export function moveColumn(columns, id, targetIndex) {
    const sourceIndex = columns.findIndex(column => column.id === id);
    if (sourceIndex < 0 || !Object.hasOwn(columns, targetIndex)) return columns;
    const moved = columns.slice();
    const [column] = moved.splice(sourceIndex, 1);
    moved.splice(targetIndex, 0, column);
    return moved;
}

function withVisibility(column, visible) {
    return { ...column, visible };
}

export function setColumnVisibility(columns, id, visible) {
    return columns.map(column => {
        if (column.id !== id) return column;
        return withVisibility(column, visible);
    });
}
