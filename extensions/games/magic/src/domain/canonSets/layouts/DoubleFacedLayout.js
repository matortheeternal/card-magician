import ScryfallLayout from './ScryfallLayout.js';

const DOUBLE_FACED_LAYOUTS = new Set(['transform', 'modal_dfc', 'reversible_card']);

export default class DoubleFacedLayout extends ScryfallLayout {
    static matches(card) {
        return DOUBLE_FACED_LAYOUTS.has(card.layout) && Boolean(card.card_faces);
    }

    cardData() {
        const [front, back] = this.faces.map(face => this.face(face));
        return { front, back };
    }
}
