import KeywordCondition from './KeywordCondition.js';
import TypeCondition from './TypeCondition.js';

const L = localize('game-magic');

export const NO_CONDITION = 'none';

const conditionTypes = [KeywordCondition, TypeCondition];

export function createCondition(data) {
    const Condition = conditionTypes.find(type => type.kind === data.kind);
    return Condition?.fromData(data) ?? null;
}

export function conditionKindOptions() {
    return [
        { id: NO_CONDITION, name: L`No condition` },
        ...conditionTypes.map(({ kind, label }) => ({ id: kind, name: label }))
    ];
}
