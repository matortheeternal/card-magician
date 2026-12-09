import FlagRule from './FlagRule.js';

const L = localize('game-magic-statistics');
const LASTING_KINDS = ['PutCountersEffect', 'EntersWithCountersEffect'];

export default class LastingEffectRule extends FlagRule {
    get label() { return L`Lasting effect`; }

    get applies() {
        return LASTING_KINDS.some(kind => this.creature.nodes({ kind }).length > 0)
            || this.creature.nodes({ kind: 'ModifyPTEffect', duration: null }).length > 0;
    }
}
