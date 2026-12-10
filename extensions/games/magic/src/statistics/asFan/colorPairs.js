import { colorCombinationSymbols } from '../colorCombinationLabels.js';
import { colorKeys } from '../../domain/colors/colorOrder.js';

const BASE_PAIRS = ['wu', 'ub', 'br', 'rg', 'wg', 'wb', 'ur', 'bg', 'wr', 'ug'];

function pairsStartingWith(first, index, keys) {
    return keys.slice(index + 1).map(second => first + second);
}

export function colorPairs() {
    const keys = colorKeys();
    const extended = keys.flatMap(pairsStartingWith)
        .filter(pair => !BASE_PAIRS.includes(pair));
    return [...BASE_PAIRS, ...extended];
}

export function colorPairCategories() {
    return colorPairs().map(id => ({ id, label: colorCombinationSymbols(id) }));
}

export function colorPairsWithin(colors) {
    return colorPairs().filter(pair => [...pair].every(color => colors.includes(color)));
}
