export function getCardFaces(card) {
    return [card?.front, card?.back].filter(Boolean);
}

const subcardFields = new Set(['bottom', 'top', 'adventure']);
const TOP_FIRST_TEMPLATES = new Set([
    'magic/M15/Aftermath', 'magic/M15/Flip', 'magic/Eighth/Flip'
]);

export function getReadingOrderHalves(face) {
    if (TOP_FIRST_TEMPLATES.has(face.template)) return [face.top, face.bottom];
    return [face.bottom, face.top];
}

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
