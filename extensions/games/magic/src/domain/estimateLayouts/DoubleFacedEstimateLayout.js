import EstimateLayout from './EstimateLayout.js';

export default class DoubleFacedEstimateLayout extends EstimateLayout {
    static matches(card) {
        return Boolean(card.back);
    }

    get id() {
        return 'transform';
    }

    get faces() {
        return [this.card.front, this.card.back];
    }

    get scoredFaces() {
        return [this.card.front];
    }
}
