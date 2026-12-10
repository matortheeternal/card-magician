import { colorKeys } from '../../domain/colors/colorOrder.js';

const ANY_COLOR_TAGS = ['tutor-land-basic', 'fetchland', 'repeatable-treasures'];

function coloredMana(producedMana) {
    const colors = producedMana.map(symbol => symbol.toLowerCase());
    return colorKeys().filter(color => colors.includes(color));
}

export function fixingColors(producedMana, tags) {
    if (ANY_COLOR_TAGS.some(tag => tags.has(tag))) return colorKeys();
    const colors = coloredMana(producedMana);
    return colors.length > 1 ? colors : [];
}
