export default function computeAutoWatermark(card) {
    const colors = Object.keys(card.colorIdentity.getColorsFromSources());
    if (colors.length !== 1) return null;
    return `mana/${colors[0]}`;
}
