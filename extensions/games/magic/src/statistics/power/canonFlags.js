const L = localize('game-magic-statistics');

const CANON_FLAG_LABELS = {
    'value:interaction': () => L`More interaction than canon`,
    'value:cards': () => L`More card advantage than canon`,
    'value:mana': () => L`More mana than canon`,
    'stat:statsPerMana': () => L`Bigger body than canon`,
    'value:conditionLoss': () => L`Mostly inactive`
};

export function canonFlagIds(record) {
    return [...new Set(record.cardPower.canonFlags.map(flag => flag.feature))];
}

export function canonFlagCategories(records) {
    const ids = new Set(records.flatMap(canonFlagIds));
    return [...ids].map(id => ({ id, label: CANON_FLAG_LABELS[id]?.() ?? id }));
}
