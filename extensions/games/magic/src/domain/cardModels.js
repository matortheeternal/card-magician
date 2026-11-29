export function getCardFaces(card) {
    return [card?.front, card?.back].filter(Boolean);
}

const subcardFields = new Set(['bottom', 'top', 'adventure']);

export function getSubcardModels(face) {
    return face.subcards ?? Object.entries(face)
        .filter(([key, value]) => value && typeof value === 'object'
            && (subcardFields.has(key) || typeof value.rulesText === 'string'))
        .map(([, value]) => value);
}

export function getFaceModels(face) {
    return [face, ...getSubcardModels(face)];
}

export function getCardModels(card) {
    return getCardFaces(card).flatMap(getFaceModels);
}
