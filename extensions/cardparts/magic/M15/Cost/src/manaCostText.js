function hasCustomOrder(card) {
    return card.symbolOrder === 'custom';
}

export function manaCostToText(manaCost, card) {
    const { ManaCost } = activeGame.ManaScribe;
    const ordered = !hasCustomOrder(card);
    const plain = manaCost.toString(false, ordered);
    const braced = manaCost.toString(true, ordered);
    const isPlainLossless = ManaCost.parse(plain).toString(true, false) === braced;
    return isPlainLossless ? plain : braced;
}

export function textToManaCost(text, card) {
    const { ManaCost } = activeGame.ManaScribe;
    const manaCost = ManaCost.parse(text);
    return hasCustomOrder(card) ? manaCost : new ManaCost(manaCost.orderedSymbols);
}
