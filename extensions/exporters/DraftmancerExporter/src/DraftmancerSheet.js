export default class DraftmancerSheet {
    constructor(name, cards, poolWeight) {
        this.name = name;
        this.cards = cards;
        this.poolWeight = poolWeight;
    }

    get weight() {
        return this.poolWeight * this.cards.length;
    }

    toText(referenceOf) {
        const lines = this.cards.map(card => `1 ${referenceOf(card)}`);
        return [`[${this.name}]`, ...lines].join('\n');
    }
}
