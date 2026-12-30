import GradientCardFrame from '../../ClassicFrame/src/GradientCardFrame.js';
import FooterColor from '../../ClassicFrame/src/mixins/FooterColor.js';
import TitleColor from '../../ClassicFrame/src/mixins/TitleColor.js';
import HalfFrame from './mixins/HalfFrame.js';

export default class ClassicSplitHalf extends GradientCardFrame.with(
    HalfFrame,
    FooterColor,
    TitleColor,
) {
    get frameId() {
        return 'classic';
    }

    get frameExt() {
        return '.webp';
    }

    /* --- TYPOGRAPHY --- */
    get typeFont() {
        return { family: 'MPlantin', size: 16.75 };
    }

    /* --- LANDS --- */
    get landTrimMaskUrl() {
        return `${this.frameBlendMaskFolder}/blend_land.webp`;
    }

    coloredBlend(folder, card, options) {
        const image = super.coloredBlend(folder, card, options);
        if (!this.isLand) return image;
        return this.ctx.maskedBlend(
            image,
            this.resolveColorKey(folder, 'c', options),
            this.landTrimMaskUrl
        );
    }
}
