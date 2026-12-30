import CardFrame from './CardFrame.js';
import ART_SIZES from './artSizes.js';
import Border from './mixins/Border.js';
import Frame from './mixins/Frame.js';
import Scrolls from './mixins/Scrolls.js';
import Node from './mixins/Node.js';
import Crowns from './mixins/Crowns.js';
import Alias from './mixins/Alias.js';
import PT from './mixins/PT.js';
import hasDevoid from './hasDevoid.js';
import isNotched from './isNotched.js';
import { isPointedSymbol, isSymbolOnRight } from './faceSymbolShape.js';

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
        return {
            borderless: ART_SIZES.borderless,
            frameless: ART_SIZES.frameless,
        };
    }

    get defaultArtSize() {
        return 'borderless';
    }

    get stampShape() {
        const shape = this.card.resolvedStamp?.backing;
        return STAMP_SHAPES.has(shape) ? shape : null;
    }

    get isNotched() {
        return isNotched(this.card);
    }

    shapedName(...names) {
        return [
            ...names,
            this.stampShape,
            this.isNotched && 'notched'
        ].filter(Boolean).join('_');
    }

    /* --- BLENDS --- */
    get isDevoid() {
        return hasDevoid(this.card);
    }

    get nameBarMaskFolders() {
        return [this.frameBlendMaskFolder, this.nodeBlendMaskFolder];
    }

    coloredBlend(folder, card, options) {
        const image = super.coloredBlend(folder, card, options);
        if (!this.isDevoid) return image;
        const colorless = `${folder}/c${options.ext}`;
        const maskFolder = options.blendMaskFolder;
        if (!this.nameBarMaskFolders.includes(maskFolder)) return colorless;
        return this.ctx.maskedBlend(image, colorless, `${maskFolder}/blend_devoid.webp`);
    }

    getColorSplitMask() {
        const direction = this.isVerticalHybrid ? 'vertical' : 'horizontal';
        return this.resolveAssetPath(`mask/split/${direction}.webp`);
    }

    /* --- BORDER --- */
    get footerOverBorder() {
        return true;
    }

    get borderMaskFilename() {
        return `${this.shapedName('borderless')}.webp`;
    }

    get framelessBorderMaskUrl() {
        const suffix = this.showCrown ? '_crown' : '';
        const path = `${this.borderMaskFolder}/frameless_sides${suffix}.webp`;
        return this.resolveAssetPath(path);
    }

    get borderMask() {
        if (this.artSize !== 'frameless') return super.borderMask;
        return this.ctx.combineBlend(
            this.borderMaskUrl,
            this.framelessBorderMaskUrl,
            'lighten'
        );
    }

    /* --- FRAME --- */
    get frameLookFolder() {
        return this.lookFolder;
    }

    get frameFolder() {
        const shape = this.shapedName(this.stampShape ? null : 'standard');
        return this.resolveAssetPath(`frame/${this.frameLookFolder}/${shape}`);
    }

    get frameBlendMaskFolder() {
        return this.resolveAssetPath(`mask/${this.frameLookFolder}`);
    }

    get frameCutMasks() {
        if (!this.showNode) return [];
        return [this.resolveAssetPath('mask/frame/borderless_no_name.webp')];
    }

    get frameHasLandTemplates() {
        return this.isWithoutColor;
    }

    maskFrame(image) {
        return image;
    }

    /* --- FACE SYMBOL --- */
    get showNode() {
        return Boolean(this.card.hasFaceSymbol?.());
    }

    get isSymbolOnRight() {
        return isSymbolOnRight(this.card);
    }

    get hasPointedNode() {
        return !this.showCrown && isPointedSymbol(this.card);
    }

    get nodeSubfolder() {
        if (this.isSymbolOnRight) return 'circle_right';
        return this.hasPointedNode ? 'eye' : 'circle';
    }

    get nodeFolder() {
        const folder = `element/node/${this.lookFolder}/${this.nodeSubfolder}`;
        return this.resolveAssetPath(folder);
    }

    get nodeBlendMaskFolder() {
        return this.resolveAssetPath(`mask/${this.lookFolder}/${this.nodeSubfolder}`);
    }

    get nodeId() {
        return this.isSymbolOnRight ? 'node-right' : 'node';
    }

    /* --- CROWN --- */
    get symbolCrownSubfolder() {
        return this.isSymbolOnRight ? 'outlined_symbol_right' : 'outlined_symbol';
    }

    get crownFolder() {
        const subfolder = this.showNode ? this.symbolCrownSubfolder : 'outlined';
        return this.resolveAssetPath(`element/crown/${subfolder}`);
    }

    get crownBlendMaskSubfolder() {
        return 'standard';
    }

    get crownMasks() {
        if (!this.card.alias) return [];
        return [this.resolveAssetPath('mask/crown/borderless_alias.webp')];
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

    getPtKey(card) {
        return this.isDevoid ? 'c' : super.getPtKey(card);
    }

    getPtPath(card) {
        if (this.showVehicleTrim) return `${this.ptFolder}/v.png`;
        return super.getPtPath(card);
    }
}
