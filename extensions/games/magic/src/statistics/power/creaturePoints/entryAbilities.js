import { isCombatRestriction } from './restrictingCounters.js';
import { isSelfEntry } from './selfEntry.js';

const EFFECT_NAME = /Effect$/;

const ENTRY_EFFECTS = {
    EntersTappedEffect: isSelfEntry,
    EntersWithCountersEffect: isSelfEntry,
    CantEffect: isCombatRestriction
};

function isEntryEffect(node) {
    return ENTRY_EFFECTS[node.constructor.name]?.(node) ?? false;
}

function effectsByAbility(walked) {
    const effects = new Map();
    for (const [node, context] of walked) {
        if (!context.ability || !EFFECT_NAME.test(node.constructor.name)) continue;
        const list = effects.get(context.ability) ?? [];
        list.push(node);
        effects.set(context.ability, list);
    }
    return effects;
}

export function entryAbilities(walked) {
    const abilities = new Set();
    for (const [ability, effects] of effectsByAbility(walked))
        if (effects.every(isEntryEffect)) abilities.add(ability);
    return abilities;
}
