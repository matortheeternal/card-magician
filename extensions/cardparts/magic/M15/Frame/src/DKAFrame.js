import CardFrame from './CardFrame.js';
import Frame from './mixins/Frame.js';
import TrimMasks from './mixins/TrimMasks.js';
import VehicleTrim from './mixins/VehicleTrim.js';
import SnowTrim from './mixins/SnowTrim.js';
import DraftTrim from './mixins/DraftTrim.js';
import Border from './mixins/Border.js';
import Scrolls from './mixins/Scrolls.js';
import Node from './mixins/Node.js';
import Crowns from './mixins/Crowns.js';
import MiracleTrim from './mixins/MiracleTrim.js';
import PT from './mixins/PT.js';
import NyxTrim from './mixins/NyxTrim.js';
import PathTrim from './mixins/PathTrim.js';
import Alias from './mixins/Alias.js';
import StampNotch from './mixins/StampNotch.js';
import STAMP_FACE_VARIANTS from './mixins/stampFaceVariants.js';

const UNSUPPORTED_ART_SIZES = new Set(['mutate', 'pumaMutate', 'spacecraft']);

const SIDES_POSITION = '0 31.5px';
const TYPEBAR_POSITION = '0 30px';
const NYX_SIDES_POSITION = '0 68px';

const DKA_ART_SIZES = {
    standard: {
        width: 332,
        height: 425,
        mask: 'frame.webp',
        typebarMask: 'typebar.webp',
        sidesMask: 'sides.webp',
    },
    frameless: {
        width: 343,
        height: 471,
        mask: 'frame_expanded.webp',
        typebarMask: 'typebar_expanded.webp',
        expanded: true,
    },
    borderless: {
        width: 375,
        height: 467,
        mask: 'frame_expanded.webp',
        typebarMask: 'typebar_expanded.webp',
        expanded: true,
    },
};

function isUnsupportedLayout(card) {
    if (card.isStation?.() || card.hasLevels?.()) return true;
    if (card.mutateStyle === 'standard') return true;
    if (UNSUPPORTED_ART_SIZES.has(card.artSize)) return true;
    return Boolean(activeGame?.textStructures?.matchPrototype?.(card.rulesText ?? ''));
}

export default class DKAFrame extends CardFrame.with(
    Frame,
    TrimMasks,
    VehicleTrim,
    SnowTrim,
    NyxTrim,
    PathTrim,
    DraftTrim,
    Border,
    Scrolls,
    Node,
    Crowns,
    MiracleTrim,
    Alias,
    PT,
    StampNotch,
) {
    static matches(card) {
        if (card.frame !== 'dka') return false;
        return !isUnsupportedLayout(card);
    }

    get artSizes() {
        return DKA_ART_SIZES;
    }

    get frameMaskFolder() {
        return this.resolveAssetPath('mask/dka');
    }

    get frameId() {
        return 'dka';
    }

    get trimMaskFilename() {
        return 'fullart.webp';
    }

    get stampNotchVariant() {
        const face = STAMP_FACE_VARIANTS[this.frameSubfolder];
        return face ? `dka/${face}` : 'dka';
    }

    get stampNotchFill() {
        return `${this.stampNotchShapeFolder}/fill.png`;
    }

    get crownMasks() {
        const masks = super.crownMasks;
        if (this.artSize === 'borderless' && this.showMiracleTrim)
            masks.push(this.resolveAssetPath('mask/frame/crown_miracle_borderless.webp'));
        return masks;
    }

    async positionedBackground(id, image, maskFilename, backgroundPosition) {
        const maskUrl = `${this.frameMaskFolder}/${maskFilename}`;
        const masked = this.ctx.maskImage(image, maskUrl);
        const bg = await this.background(id, masked);
        bg.style.backgroundPosition = backgroundPosition;
        return bg;
    }

    async sidesBackground(image) {
        const { sidesMask } = this.artSizeSettings;
        if (!sidesMask) return null;
        return this.positionedBackground('dka-sides', image, sidesMask, SIDES_POSITION);
    }

    async resolveFrame(card) {
        const image = this.coloredBlend(this.frameFolder, card, {
            ext: this.frameExt,
            blendMaskFolder: this.frameBlendMaskFolder,
            hasLandTemplates: this.frameHasLandTemplates,
            hasClearVariant: true,
        });
        const frameImage = this.applyMasks(this.maskFrame(image), this.frameCutMasks);
        const tint = this.resolveAssetPath('element/dka/tint.webp');
        const { typebarMask } = this.artSizeSettings;
        return [
            await this.background('dka-tint', tint),
            await this.background(this.frameId, frameImage),
            await this.sidesBackground(image),
            await this.positionedBackground(
                'dka-typebar', image, typebarMask, TYPEBAR_POSITION
            ),
        ];
    }

    async resolveNyxTrim(card) {
        if (!this.showNyxTrim) return null;
        if (this.numTrims > 0) return super.resolveNyxTrim(card);
        this.numTrims += 1;
        const image = this.coloredBlend(this.nyxFolder, card, {
            ext: '.webp',
            blendMaskFolder: this.nyxBlendMaskFolder,
        });
        const main = this.ctx.maskImage(image, `${this.frameMaskFolder}/nyx_trim.webp`);
        return [
            await this.background('nyx-trim', main),
            await this.positionedBackground(
                'nyx-trim-sides', image, 'nyx_trim_sides.webp', NYX_SIDES_POSITION
            ),
        ];
    }
}
