import PointRule from './PointRule.js';

const L = localize('game-magic-statistics');

export default class KeywordCounterRule extends PointRule {
    get label() { return L`Keyword counters`; }

    get points() {
        return this.creature.counters.keywords;
    }
}
