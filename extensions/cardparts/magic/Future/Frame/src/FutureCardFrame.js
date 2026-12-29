import CardFrame from '../../../M15/Frame/src/CardFrame.js';
import Frame from '../../../M15/Frame/src/mixins/Frame.js';
import Border from '../../../M15/Frame/src/mixins/Border.js';
import PT from '../../../M15/Frame/src/mixins/PT.js';
import imageUrl from '../../../M15/Color/src/imageUrl.js';
import FutureColors from './mixins/FutureColors.js';

const ART_SIZES = {
    standard: { width: 356, height: 396 }
};

const BLACK_TITLE_KEYS = new Set(['w', 'a', 'c']);
const BLACK_FOOTER_KEYS = new Set(['w', 'a', 'c']);
const RIM_KEYS = new Set(['w', 'u', 'b', 'r', 'g']);

export default class FutureCardFrame extends CardFrame.with(
    Frame,
    Border,
    PT,
    FutureColors,
) {
    resolveAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    get artSizes() {
        return ART_SIZES;
    }

    get frameExt() {
        return '.webp';
    }

    get frameId() {
        return this.frameSubfolder;
    }

    get frameFolder() {
        return this.resolveAssetPath(`${this.frameSubfolder}/frame`);
    }

    get frameBlendMaskFolder() {
        return this.resolveAssetPath('mask/frame');
    }

    maskFrame(image) {
        return image;
    }

    get borderMaskUrl() {
        return this.resolveAssetPath('mask/border.webp');
    }

    get isDualLand() {
        return this.isLand && this.isTwoColor(this.card);
    }

    get isHybridSpell() {
        return Boolean(this.card.colorIdentity?.isHybrid?.()) && !this.isLand;
    }

    get isPlainGold() {
        return this.card.multicolorGradient === 'none'
            && Boolean(this.card.colorIdentity?.isMulticolor?.())
            && !this.isLand;
    }

    get hybridBlendKey() {
        if (this.card.hybridBlendStyle === 'gold') return 'm';
        return 'h';
    }

    get useLandHybridBlend() {
        return false;
    }

    get useMulticolorBlend() {
        if (this.card.multicolorGradient === 'full') return false;
        return super.useMulticolorBlend && !this.isPlainGold;
    }

    get useArtifactBlend() {
        if (this.card.artifactGradient === 'full') return false;
        return super.useArtifactBlend;
    }

    dualLandRightPath(folder, left, right, ext) {
        if (left === 'w') return `${folder}/dual/dark/${right}${ext}`;
        if (right === 'w') return `${folder}/dual/light/w${ext}`;
        return `${folder}/dual/${right}${ext}`;
    }

    resolveDualLand(folder, card, options) {
        const colors = card.colorIdentity.colors;
        const [left, right] = this.getHybridOrder(card, colors[0].char, colors[1].char);
        const leftPath = `${folder}/dual/${left}${options.ext}`;
        const rightPath = this.dualLandRightPath(folder, left, right, options.ext);
        return this.blendColorPair(leftPath, rightPath, options);
    }

    resolveColored(folder, card, options) {
        if (options.useDualLand && this.isDualLand)
            return this.resolveDualLand(folder, card, options);
        if (this.isPlainGold)
            return this.resolveColorKey(folder, 'm', options);
        return super.resolveColored(folder, card, options);
    }

    async resolveFrame(card) {
        const image = this.coloredBlend(this.frameFolder, card, {
            ext: this.frameExt,
            blendMaskFolder: this.frameBlendMaskFolder,
            hasLandTemplates: true,
            useDualLand: true
        });
        return this.background(this.frameId, image);
    }

    get ptFolder() {
        return this.resolveAssetPath(`${this.frameSubfolder}/pt`);
    }

    get ptBlendMaskFolder() {
        return this.resolveAssetPath('mask/pt');
    }

    get ptHybridBlendKey() {
        if (this.card.hybridBlendStyle === 'gold') return 'm';
        return 'cl';
    }

    resolvePtBase(card) {
        const options = { ext: '.webp', hasLandTemplates: true };
        if (this.isPlainGold) return this.resolveColorKey(this.ptFolder, 'm', options);
        if (this.isTwoColor(card)) {
            const colors = card.colorIdentity.colors;
            const [, right] = this.getHybridOrder(card, colors[0].char, colors[1].char);
            return this.resolveColorKey(this.ptFolder, right, options);
        }
        return this.resolveColorKey(this.ptFolder, card.getCardColorKey(), options);
    }

    getPtImage(card) {
        const base = this.resolvePtBase(card);
        this.blendMaskFolder = this.ptBlendMaskFolder;
        return this.applyMaskedBlends(
            base,
            this.isDualLand && [
                `${this.ptFolder}/cl.webp`,
                this.hybridBlendMaskUrl
            ],
            this.useMulticolorBlend && [
                `${this.ptFolder}/m.webp`,
                this.multicolorBlendMaskUrl
            ],
            this.useHybridBlend && [
                `${this.ptFolder}/${this.ptHybridBlendKey}.webp`,
                this.hybridBlendMaskUrl
            ],
            this.useArtifactBlend && [
                `${this.ptFolder}/a.webp`,
                this.artifactBlendMaskUrl
            ]
        );
    }

    async resolvePt(card) {
        const image = await imageUrl(this.getPtImage(card));
        const style = { '--pt-background': `url("${image}")` };
        return { id: 'pt', style };
    }

    get hasWhiteColor() {
        return Boolean(
            this.card.colorIdentity?.colors?.some(color => color.char === 'w')
        );
    }

    get titleTone() {
        if (this.isDualLand) return 'black';
        if (this.isHybridSpell)
            return this.card.hybridBlendStyle === 'gold' ? 'white' : 'black';
        const key = this.card.getCardColorKey();
        const isColorlessLand = this.isLand
            && !this.addsAnyColor(this.card)
            && !this.card.colorIdentity?.colors?.length;
        if (isColorlessLand) return 'black';
        return BLACK_TITLE_KEYS.has(key) ? 'black' : 'white';
    }

    get textTone() {
        if (this.isDualLand && !this.hasWhiteColor) return 'white';
        return 'black';
    }

    get footerTone() {
        if (this.isLand) return 'white';
        if (this.isArtifact) return 'black';
        if (this.isHybridSpell) return 'white';
        return BLACK_FOOTER_KEYS.has(this.card.getCardColorKey()) ? 'black' : 'white';
    }

    get leftColorKey() {
        const colors = this.card.colorIdentity?.colors || [];
        if (!this.isTwoColor(this.card)) return colors[0]?.char;
        return this.getHybridOrder(this.card, colors[0].char, colors[1].char)[0];
    }

    get iconTone() {
        if (this.isArtifact) return 'black';
        if (this.isDualLand || this.isHybridSpell)
            return this.leftColorKey === 'w' ? 'black' : 'white';
        return this.titleTone;
    }

    get buttonKey() {
        if (this.isArtifact) return 'a';
        const colorCount = this.card.colorIdentity?.colors?.length || 0;
        if (colorCount > 2) return 'm';
        return RIM_KEYS.has(this.leftColorKey) ? this.leftColorKey : 'a';
    }

    get genericButtonUrl() {
        return this.resolveAssetPath(`button/${this.buttonKey}.webp`);
    }
}
