const ALL_COLORS = [...'wubrg'];
const ANY_COLOR_TAGS = ['tutor-land-basic', 'fetchland', 'repeatable-treasures'];

function coloredMana(producedMana) {
    const colors = producedMana.map(symbol => symbol.toLowerCase());
    return ALL_COLORS.filter(color => colors.includes(color));
}

export function fixingColors(producedMana, tags) {
    if (ANY_COLOR_TAGS.some(tag => tags.has(tag))) return ALL_COLORS;
    const colors = coloredMana(producedMana);
    return colors.length > 1 ? colors : [];
}
