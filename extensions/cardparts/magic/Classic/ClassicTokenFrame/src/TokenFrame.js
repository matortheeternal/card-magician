import GradientCardFrame from '../../ClassicFrame/src/GradientCardFrame.js';
import Frame from '../../../M15/Frame/src/mixins/Frame.js';
import Border from '../../../M15/Frame/src/mixins/Border.js';
import FooterColor from '../../ClassicFrame/src/mixins/FooterColor.js';
import TitleColor from '../../ClassicFrame/src/mixins/TitleColor.js';

const ART_SIZES = {
    standard: { width: 288, height: 268 },
};

const PRINTED_WORD = 'TOKEN';
const NAME_FONT_SIZES = { matrix: 22.5, magicMedieval: 21.5, mplantin: 22.5 };
const PRINTED_WORD_FONT_SIZES = { matrix: 25, magicMedieval: 24, mplantin: 25 };
const PRINTED_WORD_STYLE = { 'letter-spacing': '0.19em', padding: '0 0 0.8px 0.13em' };

const TEXT_BOX_BLEND = [0.157, 0, 0.844, 0];
const VERTICAL_TEXT_BOX_BLEND = [0, 0.704, 0, 0.864];

export default class TokenFrame extends GradientCardFrame.with(
    Frame,
    Border,
    FooterColor,
    TitleColor,
) {
    static matches() {
        return true;
    }

    get artSizes() {
        return ART_SIZES;
    }

    resolveAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    /* --- FRAME --- */
    get frameExt() {
        return '.webp';
    }

    get frameSubfolder() {
        return 'token';
    }

    get frameMaskFilename() {
        return 'token.webp';
    }

    get frameHasLandTemplates() {
        return false;
    }

    get frameBlendMaskFolder() {
        return this.resolveAssetPath('mask/token');
    }

    get frameId() {
        return 'token';
    }

    /* --- TEXT BOX --- */
    get useTextBoxGradient() {
        return this.card.multicolorGradient === 'textBox';
    }

    get isPlainGold() {
        return super.isPlainGold || (this.useTextBoxGradient && this.isGold);
    }

    get useTextBoxBlend() {
        return this.useTextBoxGradient
            && this.isGold
            && this.isTwoColor(this.card);
    }

    get textBoxBlendCoords() {
        return this.isVerticalHybrid ? VERTICAL_TEXT_BOX_BLEND : TEXT_BOX_BLEND;
    }

    resolveTextBox(card, options) {
        return this.resolveHybridColored(this.resolveAssetPath('element/textbox'), card, {
            ...options,
            blendCoords: this.textBoxBlendCoords
        });
    }

    coloredBlend(folder, card, options) {
        const image = super.coloredBlend(folder, card, options);
        if (!this.useTextBoxBlend) return image;
        return this.ctx.maskedBlend(
            this.resolveTextBox(card, options),
            image,
            this.gradientMaskUrl('textbox')
        );
    }

    /* --- BORDER --- */
    get borderMaskFilename() {
        return 'token.webp';
    }

    /* --- TYPOGRAPHY --- */
    get showsPrintedWord() {
        return this.card.name === PRINTED_WORD;
    }

    get defaultNameFont() {
        return 'mplantin';
    }

    get nameFontSizes() {
        return this.showsPrintedWord ? PRINTED_WORD_FONT_SIZES : NAME_FONT_SIZES;
    }

    get nameStyle() {
        return this.showsPrintedWord ? PRINTED_WORD_STYLE : super.nameStyle;
    }

    get typeFont() {
        return { family: 'MPlantin', size: 17.1 };
    }
}
