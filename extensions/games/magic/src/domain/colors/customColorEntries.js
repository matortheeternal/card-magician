import CardskinColor from './CardskinColor.js';
import CustomColorEntry from './CustomColorEntry.js';

function cardskinEntries(items, cardskins) {
    const entries = [];
    for (const cardskinColor of cardskins.flatMap(CardskinColor.listFor)) {
        const item = items.find(candidate => cardskinColor.isBoundTo(candidate));
        entries.push(new CustomColorEntry(item ?? null, cardskinColor));
    }
    return entries;
}

export default function customColorEntries(items, cardskins) {
    const entries = cardskinEntries(items, cardskins);
    const bound = new Set(entries.map(entry => entry.item));
    for (const item of items) {
        if (bound.has(item)) continue;
        entries.push(new CustomColorEntry(item));
    }
    return entries;
}
