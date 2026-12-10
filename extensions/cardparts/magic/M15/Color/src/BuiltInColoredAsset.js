import ColoredAsset from './ColoredAsset.js';

export default class BuiltInColoredAsset extends ColoredAsset {
    static matches(color) {
        return color.builtIn;
    }

    resolve() {
        return this.pathFor(this.color.key);
    }
}
