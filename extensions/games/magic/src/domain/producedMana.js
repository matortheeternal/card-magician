import { Query } from 'oracle-of-pie';
import { colorKeys, isColorKey } from './colors/colorOrder.js';
import {
    ANY_COLOR_MANA_PATTERN,
    ANY_TYPE_MANA_PATTERN
} from './anyColorMana.js';

const addMana = Query.compile({
    kind: 'AddManaEffect',
    subjectIsOpponent: false,
    context: { granted: false, expansion: null }
});
const manaSymbol = /\{([^{}]+)\}/g;
const COLORLESS_MANA = 'C';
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
    if (ANY_TYPE_MANA_PATTERN.test(mana)) return [...colorSymbols(), COLORLESS_MANA];
    const matches = mana.matchAll(manaSymbol);
    const symbols = Array.from(matches, match => match[1].toUpperCase())
        .filter(isProducedSymbol);
    if (ANY_COLOR_MANA_PATTERN.test(mana)) symbols.push(...colorSymbols());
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
