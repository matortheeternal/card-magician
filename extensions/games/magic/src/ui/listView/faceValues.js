import { getReadingOrderHalves } from '../../domain/cardModels.js';

function faceParts(face) {
    return [face, ...getReadingOrderHalves(face), face.adventure];
}

function cardFaces(row) {
    const back = row.back ? faceParts(row.back) : [];
    return [...faceParts(row.front), ...back].filter(Boolean);
}

export function collect(row, key, separator = ' // ') {
    return cardFaces(row).map(face => face[key]).filter(Boolean).join(separator);
}

export function collectMap(row, fn, separator = ' // ') {
    return cardFaces(row).map(face => fn(face)).filter(Boolean).join(separator);
}
