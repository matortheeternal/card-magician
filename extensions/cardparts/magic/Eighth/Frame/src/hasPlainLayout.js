export default function hasPlainLayout(card) {
    if (card.isBackDFC?.() || card.isFrontDFC?.()) return false;
    return !card.hasFaceSymbol?.() && !card.hasLevels?.();
}
