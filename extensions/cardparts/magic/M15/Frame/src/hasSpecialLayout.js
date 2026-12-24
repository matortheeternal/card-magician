export default function hasSpecialLayout(card) {
    if (card.isStation?.() || card.hasLevels?.()) return true;
    if (card.mutateStyle === 'standard') return true;
    return Boolean(activeGame?.textStructures?.matchPrototype?.(card.rulesText ?? ''));
}
