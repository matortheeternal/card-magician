import { autoColorSymbolId } from './symbolColors.js';

function getOtherFaceSymbol(card) {
    const otherFace = card.id === 'front'
        ? card.parent().back
        : card.parent().front;
    return otherFace?.faceSymbol;
}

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
    const [rule, matchData] = findMatchingRule(getOtherFaceSymbol(card));
    if (rule) return rule.resolve(card, matchData);
    return `${card.id}_triangle`;
}
