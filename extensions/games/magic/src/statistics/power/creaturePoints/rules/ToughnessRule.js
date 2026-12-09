import PointRule from './PointRule.js';

const L = localize('game-magic-statistics');

export default class ToughnessRule extends PointRule {
    get label() { return L`Toughness`; }

    get points() {
        return Math.max(0, this.creature.toughness ?? 0);
    }
}
