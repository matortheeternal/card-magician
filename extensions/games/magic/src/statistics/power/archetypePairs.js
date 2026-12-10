import { colorPairs, colorPairCategories } from '../asFan/colorPairs.js';

function isColored(combination) {
    return Boolean(combination) && combination !== 'c';
}

export function archetypePairs({ colorCombination }) {
    if (!isColored(colorCombination)) return [];
    const colors = [...colorCombination];
    return colorPairs().filter(pair => colors.every(color => pair.includes(color)));
}

export { colorPairCategories as archetypePairCategories };
