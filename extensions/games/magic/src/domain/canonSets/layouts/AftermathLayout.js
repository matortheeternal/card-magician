import SplitLayout from './SplitLayout.js';

const AFTERMATH_TEMPLATE = 'magic/M15/Aftermath';

export default class AftermathLayout extends SplitLayout {
    static matches(card) {
        return super.matches(card) && Boolean(card.keywords?.includes('Aftermath'));
    }

    cardData() {
        const [first, second] = this.faces.map(face => this.face(face));
        return {
            front: {
                rarity: this.card.rarity, template: AFTERMATH_TEMPLATE,
                top: first, bottom: second
            }
        };
    }
}
