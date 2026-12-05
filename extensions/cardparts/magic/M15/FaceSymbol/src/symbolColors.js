export const symbolColors = [
    { id: 'white', c: 'w' },
    { id: 'blue', c: 'u' },
    { id: 'black', c: 'b' },
    { id: 'red', c: 'r' },
    { id: 'green', c: 'g' },
    { id: 'multicolor', c: 'm' },
    { id: 'colorless', c: 'c' },
    { id: 'artifact', c: 'a' },
];

export function autoColorSymbolId(card, groupId) {
    const colorKey = card.getCardColorKey();
    const color = symbolColors.find(option => option.c === colorKey);
    return color ? `${groupId}/${color.id}` : null;
}
