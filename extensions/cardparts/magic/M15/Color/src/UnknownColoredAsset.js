import ColoredAssetStrategy from './ColoredAssetStrategy.js';

const COLORLESS_KEY = 'c';

export default class UnknownColoredAsset extends ColoredAssetStrategy {
    static matches() {
        return true;
    }

    resolve() {
        return this.pathFor(COLORLESS_KEY);
    }
}
