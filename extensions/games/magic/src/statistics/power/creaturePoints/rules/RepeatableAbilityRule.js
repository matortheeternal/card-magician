import PointRule from './PointRule.js';

const L = localize('game-magic-statistics');

function isUnrestricted(ability) {
    return Boolean(ability.isRepeatable) && !ability.limitsUses;
}

export default class RepeatableAbilityRule extends PointRule {
    get label() { return L`Repeatable abilities`; }

    get points() {
        return this.creature.abilities.filter(isUnrestricted).length;
    }
}
