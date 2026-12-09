import PointRule from './PointRule.js';

const L = localize('game-magic-statistics');
const NON_SCORING_KEYWORDS = new Set(['crew']);

function abilityCount(ability) {
    if (!ability.isKeywordAbility) return 1;
    const names = ability.conferredKeywordNames;
    if (!names.length) return 1;
    return names.filter(name => !NON_SCORING_KEYWORDS.has(name)).length;
}

export default class AbilityRule extends PointRule {
    get label() { return L`Abilities`; }

    get points() {
        const abilities = this.creature.abilities.filter(ability =>
            !this.creature.isEntryAbility(ability));
        const counts = abilities.map(abilityCount);
        return counts.reduce((sum, count) => sum + count, 0);
    }
}
