import BaseWalkerFrame from '../../../M15/WalkerFrame/src/BaseWalkerFrame.js';
import WalkerAbilities from '../../../M15/WalkerFrame/src/WalkerAbilities.js';
import Frame from '../../../M15/Frame/src/mixins/Frame.js';
import Border from '../../../M15/Frame/src/mixins/Border.js';
import FooterColor from '../../Frame/src/mixins/FooterColor.js';

const ART_SIZES = {
    standard: { width: 326, height: 427 },
};

export default class WalkerFrame extends BaseWalkerFrame.with(
    Frame,
    Border,
    WalkerAbilities,
    FooterColor,
) {
    static matches() {
        return true;
    }

    resolveAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    get artSizes() {
        return ART_SIZES;
    }

    /* --- FRAME --- */
    get frameId() {
        return 'standard';
    }

    get hasRing() {
        return this.frameSubfolder !== 'standard';
    }

    get frameVariant() {
        return `${this.frameSubfolder}/${this.frameHeight}`;
    }

    get frameFolder() {
        return this.resolveAssetPath(`frame/${this.frameVariant}`);
    }

    get frameBlendMaskFolder() {
        return this.resolveAssetPath(`mask/${this.frameVariant}`);
    }

    get frameHasLandTemplates() {
        return false;
    }

    maskFrame(image) {
        return image;
    }

    get hybridBlendKey() {
        return super.hybridBlendKey === 'm' ? 'm' : 'cl';
    }

    resolveColored(folder, card, options) {
        return this.isLand && this.isWithoutColor
            ? `${folder}/cl.webp`
            : super.resolveColored(folder, card, options);
    }

    coloredBlend(folder, card, options) {
        const image = super.coloredBlend(folder, card, options);
        return this.applyMaskedBlends(
            image,
            this.isLand && [`${folder}/cl.webp`, this.artifactBlendMaskUrl]
        );
    }

    /* --- BORDER --- */
    get borderMaskFilename() {
        return `${this.frameSubfolder}.webp`;
    }

    get borderCutMasks() {
        return [];
    }

    /* --- ABILITIES --- */
    resolveAbilityBorder(type) {
        return this.resolveAssetPath(`stripe/${type}.webp`);
    }

    /* --- FOOTER --- */
    get hasLightFooter() {
        return !activeGame.borderColors.isLight(this.card.resolved.borderColor);
    }
}
