import { getCardFaceColors } from '../../domain/ColorIdentity.js';
import { getCardModels } from '../../domain/cardModels.js';

const colorIndices = 'WUBRG';

function extractFaceColors(face) {
    if (!face) return [];
    return getCardFaceColors(face).map(c => c.char.toUpperCase());
}

export function colorIndex(color) {
    return (colorIndices.indexOf(color) + 1) || 10;
}

function extractRowColors(card) {
    const models = getCardModels(card.original);
    const colors = [...new Set(models.flatMap(extractFaceColors))];
    return colors.sort((a, b) => colorIndex(a) - colorIndex(b));
}

export function compareColorLists(colorsA, colorsB) {
    if (colorsA.length > colorsB.length) return 1;
    if (colorsA.length < colorsB.length) return -1;

    for (let i = 0; i < colorsA.length; i++) {
        const aIndex = colorIndex(colorsA[i]);
        const bIndex = colorIndex(colorsB[i]);
        if (aIndex > bIndex) return 1;
        if (aIndex < bIndex) return -1;
    }
    return 0;
}

export default function compareRowColors(a, b) {
    return compareColorLists(extractRowColors(a), extractRowColors(b));
}
