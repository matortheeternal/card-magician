export default function cardskinGlyphUrl(binding) {
    if (!binding) return null;
    return activeGame.getCardskin(binding.id)?.glyphUrl(binding.color) ?? null;
}
