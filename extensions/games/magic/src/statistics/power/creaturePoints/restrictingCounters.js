const COUNTER_CONDITION = /\bhas an? ([a-z+/-]+(?: [a-z]+)?) counter/i;

export function isCombatRestriction(node) {
    if (node.subject?.controlledByOpponent) return false;
    return Boolean(node.preventsAttacking || node.preventsBlocking);
}

function restrictedSentences(walked) {
    const sentences = new Set();
    for (const [node, context] of walked) {
        if (node.constructor.name === 'CantEffect' && isCombatRestriction(node))
            sentences.add(context.sentence);
    }
    return sentences;
}

export function restrictingCounterKinds(walked) {
    const sentences = restrictedSentences(walked);
    const kinds = [];
    for (const [node, context] of walked) {
        if (node.constructor.name !== 'TrailingCondition') continue;
        if (!sentences.has(context.sentence)) continue;
        const match = COUNTER_CONDITION.exec(node.raw ?? '');
        if (match) kinds.push(match[1].toLowerCase());
    }
    return kinds;
}
