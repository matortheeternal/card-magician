import ColoredAsset from './ColoredAsset.js';

export default class CardskinColoredAsset extends ColoredAsset {
    static matches(color) {
        return Boolean(color.cardskinUrl);
    }

    resolve() {
        return this.color.cardskinUrl;
    }
}
