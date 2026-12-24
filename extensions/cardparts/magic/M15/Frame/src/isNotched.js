export default function isNotched(card) {
    if (card.isBackDFC?.()) return false;
    if (card.faceSymbol === 'meld') return true;
    return Boolean(card.isFrontDFC?.() && card.isTransform?.());
}
