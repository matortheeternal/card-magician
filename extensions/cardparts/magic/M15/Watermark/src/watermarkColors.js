/**
 * Whether a card face is a land or takes a land's colors.
 *
 * @param {CardFace} card
 * @returns {boolean}
 */
export function hasLandColors(card) {
    return Boolean(card.isLand?.() || card.colorIdentity?.isLand?.());
}

/**
 * The color keys a card face's own colors tint its watermark with: two for a
 * hybrid watermark, in the order they are blended, and one for any other.
 *
 * @param {CardFace} card
 * @returns {string[]}
 */
export function watermarkColors(card) {
    const colors = card.colorIdentity?.colors || [];
    if (colors.length !== 2 || card.colorIdentity?.hasAnyColorSource?.())
        return [card.getCardColorKey?.() || 'c'];

    const [first, second] = colors.map(color => color.char);
    const frame = card.activeFrame?.();
    return frame?.getHybridOrder
        ? frame.getHybridOrder(card, first, second)
        : [first, second];
}
