import BaseWalkerFrame from './BaseWalkerFrame.js';
import Border from '../../Frame/src/mixins/Border.js';
import isNotched from '../../Frame/src/isNotched.js';
import Bars from './Bars.js';
import WalkerAbilities from './WalkerAbilities.js';

const STAMP_SHAPES = new Set(['round', 'triangle']);

const Pinline = {
    group: 'frame',
    resolve: 'resolvePinline',
    mixin: {
        async resolvePinline(card) {
            const folder = this.resolveBorderlessPath(`frame/${this.panelShape}`);
            const image = this.resolveColored(folder, card, { ext: this.frameExt });
            return this.background(this.frameId, image);
        }
    }
};

export default class BorderlessWalkerFrame extends BaseWalkerFrame.with(
    Border,
    Pinline,
    Bars,
    WalkerAbilities,
) {
    static matches(card) {
        return card.artSize === 'borderless';
    }

    get artSizes() {
        return { borderless: { width: 375, height: 523 } };
    }

    get artSize() {
        return 'borderless';
    }

    get frameId() {
        return 'borderless';
    }

    get boxLook() {
        return 'light';
    }

    get stampShape() {
        const shape = this.card.resolvedStamp?.backing;
        return STAMP_SHAPES.has(shape) ? shape : null;
    }

    get outlineShape() {
        const shape = this.stampShape ?? 'standard';
        return isNotched(this.card) ? `${shape}_notched` : shape;
    }

    get panelShape() {
        return `${this.frameHeight}/${this.outlineShape}`;
    }

    resolveBorderlessPath(path) {
        return this.resolveWalkerAssetPath(`borderless/${path}`);
    }

    getColorSplitMask() {
        const direction = this.isVerticalHybrid ? 'vertical' : 'horizontal';
        return this.resolveAssetPath(`mask/split/${direction}.webp`);
    }

    /* --- BORDER --- */
    get borderMaskUrl() {
        const name = this.outlineShape.replace('standard', 'borderless');
        return this.resolveWalkerAssetPath(`mask/border/${name}.webp`);
    }

    get footerOverBorder() {
        return true;
    }

    /* --- FLAG --- */
    get flagShowsOtherFaceColor() {
        return true;
    }

    /* --- TEXT BOX --- */
    resolveAbilityBorder(type) {
        return this.resolveBorderlessPath(`stripe/${this.boxLook}/${type}.webp`);
    }

    async resolveAbilities(card) {
        const { id, style } = await super.resolveAbilities(card);
        const boxPath = `box/${this.boxLook}/${this.panelShape}.webp`;
        const box = this.resolveBorderlessPath(boxPath);
        const loyalty = this.resolveBorderlessPath('loyalty/box.webp');
        return {
            id,
            style: {
                ...style,
                '--walker-box-bg': `url("${box}")`,
                '--walker-loyalty-bg': `url("${loyalty}")`,
            }
        };
    }
}
