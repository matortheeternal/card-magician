import FlagRule from './FlagRule.js';

const L = localize('game-magic-statistics');

export default class LastingEffectRule extends FlagRule {
    get label() { return L`Lasting effect`; }

    get applies() {
        return this.creature.nodes({ kind: 'PutCountersEffect' }).length > 0
            || this.creature.nodes({ kind: 'ModifyPTEffect', duration: null }).length > 0;
    }
}
