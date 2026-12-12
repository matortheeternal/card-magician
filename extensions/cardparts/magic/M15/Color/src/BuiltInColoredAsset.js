import ColoredAssetStrategy from './ColoredAssetStrategy.js';

export default class BuiltInColoredAsset extends ColoredAssetStrategy {
    static matches(color) {
        return color.builtIn;
    }

    resolve() {
        return this.pathFor(this.color.key);
    }
}
