import ScryfallLayout from './ScryfallLayout.js';

const FLIP_TEMPLATE = 'magic/M15/Flip';
const TEMPLATES_BY_FRAME = { 2003: 'magic/Eighth/Flip' };

export default class FlipLayout extends ScryfallLayout {
    static matches(card) {
        return card.layout === 'flip';
    }

    get template() {
        return TEMPLATES_BY_FRAME[this.card.frame] ?? FLIP_TEMPLATE;
    }

    cardData() {
        const [top, bottom] = this.faces.map(face => this.face(face));
        return {
            front: { rarity: this.card.rarity, template: this.template, top, bottom }
        };
    }
}
