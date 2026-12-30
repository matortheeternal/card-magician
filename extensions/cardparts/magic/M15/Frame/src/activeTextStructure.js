function fallbackTextStructure(card) {
    if (card.mutateStyle === 'standard') return 'mutate';
    if (activeGame?.textStructures?.matchStatBox?.(card.rulesText ?? ''))
        return 'statBox';
    if (card.hasLevels?.()) return 'leveler';
    if (card.hasD20?.()) return 'd20';
    if (card.isStation?.()) return 'station';
    return 'none';
}

export default function activeTextStructure(card) {
    const resolve = activeGame?.textStructures?.resolveActiveTextStructure;
    if (resolve) return resolve(card);
    if (card.textStructure && card.textStructure !== 'auto') return card.textStructure;
    return fallbackTextStructure(card);
}
