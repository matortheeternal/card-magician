import ScryfallLayout from './ScryfallLayout.js';

export default class SplitLayout extends ScryfallLayout {
    static matches(card) {
        return card.layout === 'split';
    }

    cardData() {
        const [first, second] = this.faces.map(face => this.face(face));
        return { front: { rarity: this.card.rarity, bottom: first, top: second } };
    }
}
