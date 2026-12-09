import EstimateLayout from './EstimateLayout.js';

export default class AdventureEstimateLayout extends EstimateLayout {
    static matches(card) {
        return Boolean(card.front?.adventure);
    }

    get id() {
        return 'adventure';
    }

    get faces() {
        return [this.card.front, this.card.front.adventure];
    }
}
