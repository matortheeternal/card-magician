export function resolveColumnId(column) {
    return column.id ?? column.label.normalizeWords().toCamelCase();
}
