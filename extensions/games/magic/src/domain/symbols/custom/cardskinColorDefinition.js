export default function cardskinColorDefinition(binding) {
    if (!binding) return null;
    const cardskin = activeGame.getCardskin(binding.id);
    return cardskin?.metadata.colors?.[binding.color] ?? null;
}
