import ColoredAssetStrategy from './ColoredAssetStrategy.js';

export default class CardskinColoredAsset extends ColoredAssetStrategy {
    static matches(color) {
        return Boolean(color.cardskinUrl);
    }

    resolve() {
        return this.color.cardskinUrl;
    }
}
