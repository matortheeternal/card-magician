import ColoredAsset from './ColoredAsset.js';

const COLORLESS_KEY = 'c';

export default class UnknownColoredAsset extends ColoredAsset {
    static matches() {
        return true;
    }

    resolve() {
        return this.pathFor(COLORLESS_KEY);
    }
}
