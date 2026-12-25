import GradientCardFrame from '../../../Classic/ClassicFrame/src/GradientCardFrame.js';
import FooterColor from '../../../Classic/ClassicFrame/src/mixins/FooterColor.js';
import Frame from '../../../M15/Frame/src/mixins/Frame.js';
import Border from '../../../M15/Frame/src/mixins/Border.js';
import TitleColor from './mixins/TitleColor.js';
import { ringOrder, matchesLines } from './dualLandColors.js';

const OLD_AURA_PATTERN = /^Enchant /i;

export default class AlphaCardFrame extends GradientCardFrame.with(
    Frame,
    Border,
    FooterColor,
    TitleColor,
) {
    resolveAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    /* --- CARD TYPES --- */
    get isAura() {
        return OLD_AURA_PATTERN.test(this.card.superType ?? '');
    }

    get isLand() {
        return super.isLand && !this.isAura;
    }

    get isArtifact() {
        return super.isArtifact && !this.isAura;
    }

    /* --- FRAME --- */
    get frameExt() {
        return '.webp';
    }

    get frameBlendMaskFolder() {
        return this.resolveAssetPath(`mask/${this.frameSubfolder}`);
    }

    maskFrame(image) {
        return image;
    }

    /* --- MULTICOLOR --- */
    get isPlainGold() {
        return this.card.multicolorGradient === 'none'
            && this.card.colorIdentity.isMulticolor()
            && !this.isLand;
    }

    resolveColored(folder, card, options) {
        return this.isPlainGold
            ? this.resolveColorKey(folder, 'm', options)
            : super.resolveColored(folder, card, options);
    }

    get useMulticolorBlend() {
        return super.useMulticolorBlend && !this.isPlainGold;
    }

    /* --- LANDS --- */
    get hasSetLandColoring() {
        return this.isLand
            && !this.card.isBasicLand?.()
            && this.card.landColoring !== 'mana';
    }

    coloredBlend(folder, card, options) {
        return this.hasSetLandColoring
            ? `${folder}/land/${this.card.landColoring}${options.ext}`
            : super.coloredBlend(folder, card, options);
    }

    dualLandMaskUrl(colors) {
        const variant = matchesLines(colors) ? 'matching' : 'crossed';
        return `${this.frameBlendMaskFolder}/blend_dual_${variant}.webp`;
    }

    resolveAlphaBlend(folder, card, options) {
        const colors = ringOrder(card.colorIdentity.colors.map(color => color.char));
        return this.ctx.maskedBlend(
            ...colors.map(color => this.resolveColorKey(folder, color, options)),
            this.dualLandMaskUrl(colors)
        );
    }

    /* --- BORDER --- */
    get borderMaskUrl() {
        return `${this.frameBlendMaskFolder}/border.webp`;
    }

    /* --- FOOTER --- */
    get lightFooterKeys() {
        return ['b', 'g', 'a'];
    }
}
