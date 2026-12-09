import PointRule from './PointRule.js';

const L = localize('game-magic-statistics');

function abilityCount(ability) {
    if (!ability.isKeywordAbility) return 1;
    return Math.max(1, ability.conferredKeywordNames.length);
}

export default class AbilityRule extends PointRule {
    get label() { return L`Abilities`; }

    get points() {
        const counts = this.creature.abilities.map(abilityCount);
        return counts.reduce((sum, count) => sum + count, 0);
    }
}
