import PointRule from './PointRule.js';

const L = localize('game-magic-statistics');

export default class CrewRule extends PointRule {
    get label() { return L`Crew`; }

    get points() {
        if (this.creature.isCreature) return 0;
        const cost = this.creature.crewCost;
        return cost ? -cost : 0;
    }
}
