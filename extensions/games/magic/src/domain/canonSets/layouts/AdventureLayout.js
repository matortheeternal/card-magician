import ScryfallLayout from './ScryfallLayout.js';

export default class AdventureLayout extends ScryfallLayout {
    static matches(card) {
        return Array.isArray(card.card_faces);
    }

    cardData() {
        const [main, adventure] = this.faces.map(face => this.face(face));
        return { front: { ...main, adventure } };
    }
}
