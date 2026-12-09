import PointRule from './PointRule.js';

const L = localize('game-magic-statistics');

export default class CardDrawRule extends PointRule {
    get label() { return L`Cards drawn`; }

    get points() {
        return this.creature.features.get('size:cardsDrawn') ?? 0;
    }
}
