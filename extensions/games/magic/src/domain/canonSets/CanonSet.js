export default class CanonSet {
    constructor({ code, name }, cardData, game) {
        this.code = code;
        this.name = name;
        this.pack = game.defaultPackStructure;
        this.cards = cardData.map(data => this.createCard(data, game));
    }

    createCard(data, game) {
        const card = new game.Card(data);
        card.deferKeywords(this);
        return card;
    }
}
