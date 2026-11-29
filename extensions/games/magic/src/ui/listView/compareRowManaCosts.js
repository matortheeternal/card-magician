function getManaCost(card, face) {
    return card.original[face]?.manaCost;
}

function symbolStrCompare(aCost, bCost) {
    const min = Math.min(aCost.symbols.length, bCost.symbols.length);
    for (let i = 0; i < min; i++) {
        if (aCost.symbols[i] > bCost.symbols[i]) return 1;
        if (aCost.symbols[i] < bCost.symbols[i]) return -1;
    }
    return aCost.symbols.length > bCost.symbols.length ? 1 : -1;
}

function compareManaCostValues(aCost, bCost) {
    if (!aCost && !bCost) return 0;
    if (!aCost) return -1;
    if (!bCost) return 1;
    if (aCost.cmc > bCost.cmc) return 1;
    if (aCost.cmc < bCost.cmc) return -1;
    return symbolStrCompare(aCost, bCost);
}

export default function compareRowManaCosts(a, b) {
    const aFront = getManaCost(a, 'front');
    const bFront = getManaCost(b, 'front');
    const frontCmp = compareManaCostValues(aFront, bFront);

    if (frontCmp !== 0) return frontCmp;
    const aBack = getManaCost(a, 'back');
    const bBack = getManaCost(b, 'back');
    return compareManaCostValues(aBack, bBack);
}
