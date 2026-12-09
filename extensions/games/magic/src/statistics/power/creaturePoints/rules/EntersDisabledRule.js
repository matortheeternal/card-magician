import PointRule from './PointRule.js';

const L = localize('game-magic-statistics');
const POINTS_PER_COUNTER = -2;
const ENTERS_TAPPED_POINTS = -1;

export default class EntersDisabledRule extends PointRule {
    get label() { return L`Enters disabled`; }

    get points() {
        const counters = this.creature.counters.disabling;
        if (counters) return counters * POINTS_PER_COUNTER;
        return this.creature.entersTapped ? ENTERS_TAPPED_POINTS : 0;
    }
}
