import { getOtherFace } from './helpers.js';
import { autoColorSymbolId } from './symbolColors.js';

const flipRule = ([frontKey, backKey], resolveFn = (card, id) => id) => ({
    match: str => str.match(new RegExp(`^(${frontKey}|${backKey})`)),
    resolve: (card, [str]) => {
        const otherKey = str === frontKey ? backKey : frontKey;
        return resolveFn(card, otherKey);
    }
});

const autoRules = [
    flipRule(['modal_front', 'modal_back'], autoColorSymbolId),
    flipRule(['day', 'night']),
    flipRule(['closed_fan', 'open_fan']),
];

function findMatchingRule(str) {
    if (!str) return [null, null];
    for (const rule of autoRules) {
        const matchData = rule.match(str);
        if (matchData) return [rule, matchData];
    }
    return [null, null];
}

export default function computeAutoSymbol(card) {
    if (card.id !== 'front' && card.id !== 'back') return 'eldrazi';
    const [rule, matchData] = findMatchingRule(getOtherFace(card)?.faceSymbol);
    if (rule) return rule.resolve(card, matchData);
    return `${card.id}_triangle`;
}
