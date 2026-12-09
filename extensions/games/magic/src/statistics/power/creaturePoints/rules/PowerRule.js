import PointRule from './PointRule.js';

const L = localize('game-magic-statistics');

export default class PowerRule extends PointRule {
    get label() { return L`Power`; }

    get points() {
        return Math.max(0, this.creature.power ?? 0);
    }
}
