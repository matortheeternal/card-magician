import CardFrame from './CardFrame.js';
import ART_SIZES from './artSizes.js';
import Border from './mixins/Border.js';
import Frame from './mixins/Frame.js';
import Scrolls from './mixins/Scrolls.js';
import Node from './mixins/Node.js';
import Crowns from './mixins/Crowns.js';
import Alias from './mixins/Alias.js';
import PT from './mixins/PT.js';

const STAMP_SHAPES = new Set(['round', 'triangle']);

export default class BorderlessFrame extends CardFrame.with(
    Border,
    Frame,
    Scrolls,
    Node,
    Alias,
    Crowns,
    PT,
) {
    get artSizes() {
        return { borderless: ART_SIZES.borderless };
    }

    get artSize() {
        return 'borderless';
    }

    get stampShape() {
        const shape = this.card.resolvedStamp?.backing;
        return STAMP_SHAPES.has(shape) ? shape : null;
    }

    /* --- BLENDS --- */
    getColorSplitMask() {
        const direction = this.isVerticalHybrid ? 'vertical' : 'horizontal';
        return this.resolveAssetPath(`mask/split/${direction}.webp`);
    }

    /* --- BORDER --- */
    get footerOverBorder() {
        return true;
    }

    get borderMaskFilename() {
        return this.stampShape ? `borderless_${this.stampShape}.webp` : 'borderless.webp';
    }

    /* --- FRAME --- */
    get frameFolder() {
        const shape = this.stampShape ?? 'standard';
        return this.resolveAssetPath(`frame/${this.lookFolder}/${shape}`);
    }

    get frameBlendMaskFolder() {
        return this.resolveAssetPath(`mask/${this.lookFolder}`);
    }

    get frameHasLandTemplates() {
        return !this.card.colorIdentity?.colors?.length;
    }

    maskFrame(image) {
        return image;
    }

    /* --- CROWN --- */
    get crownFolder() {
        return this.resolveAssetPath('element/crown/outlined');
    }

    get crownBlendMaskSubfolder() {
        return 'standard';
    }

    get crownMasks() {
        const masks = [...super.crownMasks];
        if (this.card.alias)
            masks.push(this.resolveAssetPath('mask/crown/borderless_alias.webp'));
        return masks;
    }

    /* --- ALIAS --- */
    get aliasSubfolder() {
        const isColorlessLand = this.isLand && this.frameHasLandTemplates;
        return isColorlessLand ? 'borderless_land' : 'borderless';
    }

    /* --- P/T --- */
    get ptSubfolder() {
        return 'borderless';
    }

    get showVehicleTrim() {
        return this.card.vehicleStyle === 'standard';
    }

    getPtPath(card) {
        if (this.showVehicleTrim) return `${this.ptFolder}/v.png`;
        return super.getPtPath(card);
    }
}
