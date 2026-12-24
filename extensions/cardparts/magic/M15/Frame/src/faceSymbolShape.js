const RIGHT_FACE_SYMBOLS = new Set(['back_triangle']);
const POINTED_FACE_SYMBOL_PREFIX = 'modal_';

export function isSymbolOnRight(card) {
    return Boolean(card.isBackDFC?.()) && RIGHT_FACE_SYMBOLS.has(card.faceSymbol);
}

export function isPointedSymbol(card) {
    return Boolean(card.faceSymbol?.startsWith(POINTED_FACE_SYMBOL_PREFIX));
}
