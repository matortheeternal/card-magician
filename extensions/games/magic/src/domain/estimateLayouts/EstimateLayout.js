export default class EstimateLayout {
    static matches() {
        return true;
    }

    constructor(card) {
        this.card = card;
    }

    get id() {
        return 'normal';
    }

    get faces() {
        return [this.card.front];
    }

    get scoredFaces() {
        return this.faces;
    }
}
