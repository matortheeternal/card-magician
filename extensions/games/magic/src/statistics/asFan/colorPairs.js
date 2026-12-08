import { colorCombinationSymbols } from '../colorCombinationLabels.js';

export const COLOR_PAIRS = ['wu', 'ub', 'br', 'rg', 'wg', 'wb', 'ur', 'bg', 'wr', 'ug'];

export function colorPairCategories() {
    return COLOR_PAIRS.map(id => ({ id, label: colorCombinationSymbols(id) }));
}

export function colorPairsWithin(colors) {
    return COLOR_PAIRS.filter(pair => [...pair].every(color => colors.includes(color)));
}
