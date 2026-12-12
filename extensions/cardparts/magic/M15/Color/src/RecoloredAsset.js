import ColoredAssetStrategy from './ColoredAssetStrategy.js';

const VARIANT_KEYS = ['w', 'u', 'b', 'r', 'g'];
const MINIMUM_TINT = 0.1;

export default class RecoloredAsset extends ColoredAssetStrategy {
    static matches(color) {
        return Boolean(color.custom);
    }

    get tintMask() {
        const variants = VARIANT_KEYS.map(key => this.pathFor(key));
        return this.ctx.colorVariationMask(variants, MINIMUM_TINT);
    }

    resolve() {
        const { recolorBase, color } = this.color.custom;
        return this.ctx.colorize(this.pathFor(recolorBase), this.tintMask, color);
    }
}
