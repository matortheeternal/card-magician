import ColoredAsset from './ColoredAsset.js';

export default class RecoloredAsset extends ColoredAsset {
    static matches(color) {
        return Boolean(color.custom);
    }

    resolve() {
        const { recolorBase, color } = this.color.custom;
        return this.ctx.colorize(this.pathFor(recolorBase), color);
    }
}
