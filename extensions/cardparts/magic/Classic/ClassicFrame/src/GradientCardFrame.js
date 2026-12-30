import ClassicCardFrame from './ClassicCardFrame.js';

export default class GradientCardFrame extends ClassicCardFrame {
    get useLandHybridBlend() {
        return false;
    }

    get useHybridBlend() {
        return false;
    }

    gradientMaskUrl(gradient) {
        return `${this.blendMaskFolder}/blend_gradient_${gradient}.webp`;
    }

    get isGold() {
        return this.card.colorIdentity.isMulticolor() && !this.isLand;
    }

    get isPlainGold() {
        return this.card.multicolorGradient === 'none' && this.isGold;
    }

    resolveColored(folder, card, options) {
        return this.isPlainGold
            ? this.resolveColorKey(folder, 'm', options)
            : super.resolveColored(folder, card, options);
    }

    get useMulticolorBlend() {
        return super.useMulticolorBlend && !this.isPlainGold;
    }

    get multicolorBlendMaskUrl() {
        return this.gradientMaskUrl(this.card.multicolorGradient);
    }

    get useArtifactBlend() {
        return super.useArtifactBlend
            && !this.useMulticolorBlend
            && this.card.artifactGradient !== 'none';
    }

    get artifactBlendMaskUrl() {
        return this.gradientMaskUrl(this.card.artifactGradient);
    }
}
