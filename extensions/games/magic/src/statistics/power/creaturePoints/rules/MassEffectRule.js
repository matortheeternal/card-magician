import FlagRule from './FlagRule.js';

const L = localize('game-magic-statistics');
const SWEEPER_TAGS = ['sweeper', 'sweeper-one-sided'];

function isEffectObject([, context]) {
    return Boolean(context.parentEffect);
}

export default class MassEffectRule extends FlagRule {
    get label() { return L`Mass effect`; }

    get applies() {
        if (this.creature.hasTag(SWEEPER_TAGS)) return true;
        const objects = this.creature.nodes({ kind: 'NounPhrase', isMass: true });
        return objects.some(isEffectObject);
    }
}
