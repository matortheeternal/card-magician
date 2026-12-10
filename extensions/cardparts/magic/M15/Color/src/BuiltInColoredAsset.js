import ColoredAsset from './ColoredAsset.js';

export default class BuiltInColoredAsset extends ColoredAsset {
    static matches() {
        return true;
    }

    resolve() {
        return this.pathFor(this.key);
    }
}
