import ColoredAsset from './ColoredAsset.js';

const COLORLESS_KEY = 'c';

export default class RecoloredAsset extends ColoredAsset {
    static matches(color) {
        return Boolean(color.custom);
    }

    resolve() {
        return this.ctx.colorize(this.pathFor(COLORLESS_KEY), this.color.custom.color);
    }
}
