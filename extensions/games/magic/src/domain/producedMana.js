import { Query } from 'oracle-of-pie';
import { colorKeys, isColorKey } from './colors/colorOrder.js';

const addMana = Query.compile({
    kind: 'AddManaEffect',
    subjectIsOpponent: false,
    context: { granted: false, expansion: null }
});
const manaSymbol = /\{([^{}]+)\}/g;
const COLORLESS_MANA = 'C';
const anyColor = /\b(?:any (?:one )?color|any combination of colors|chosen color)\b/i;
const anyType = /\b(?:any (?:one )?type|any combination of (?:mana )?types)\b/i;
const basicLandMana = new Map([
    ['Plains', 'W'], ['Island', 'U'], ['Swamp', 'B'], ['Mountain', 'R'], ['Forest', 'G']
]);

function colorSymbols() {
    return colorKeys().map(key => key.toUpperCase());
}

function isProducedSymbol(symbol) {
    return symbol === COLORLESS_MANA || isColorKey(symbol);
}

function effectMana(effect) {
    const { mana } = effect;
    if (anyType.test(mana)) return [...colorSymbols(), COLORLESS_MANA];
    const matches = mana.matchAll(manaSymbol);
    const symbols = Array.from(matches, match => match[1].toUpperCase())
        .filter(isProducedSymbol);
    if (anyColor.test(mana)) symbols.push(...colorSymbols());
    return symbols;
}

function intrinsicMana(card) {
    if (!card.isLand) return [];
    return card.subtypes.map(subtype => basicLandMana.get(subtype)).filter(Boolean);
}

export default function* producedMana(parsed) {
    yield* intrinsicMana(parsed.card);
    for (const [node, context] of parsed.walked)
        if (addMana.test(node, context)) yield* effectMana(node);
}
