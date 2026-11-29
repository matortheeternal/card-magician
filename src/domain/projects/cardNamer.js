import sanitize from 'sanitize-filename';

export function claimBaseName(cardName, usedBaseNames) {
    const base = sanitize(cardName.normalize('NFC'), {
        replacement: '-'
    }).replaceAll(' - ', '--'); // this protects us against image suffix collisions
    let name = base;
    let i = 2;
    while (usedBaseNames.includes(name.toLowerCase()))
        name = `${base}-${i++}`;
    usedBaseNames.push(name.toLowerCase());
    return name;
}

function addCardBaseName(card, usedBaseNames) {
    card.baseName = claimBaseName(card.name, usedBaseNames);
}

export function updateBaseName(card) {
    const cards = activeProject.cards.slice();
    cards.remove(card);
    const usedBaseNames = cards
        .filter(card => Boolean(card.baseName))
        .map(card => card.baseName.toLowerCase());
    addCardBaseName(card, usedBaseNames);
}
