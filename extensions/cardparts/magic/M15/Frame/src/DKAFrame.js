import CardFrame from './CardFrame.js';
import Frame from './mixins/Frame.js';
import ClearTops from './mixins/ClearTops.js';
import PumaTypeBar from './mixins/PumaTypeBar.js';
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
import hasSpecialLayout from './hasSpecialLayout.js';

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
    puma: {
        width: 375,
        height: 455,
        mask: 'frame_puma.webp',
        typebarMask: 'typebar_puma.webp',
        expanded: true,
        pumaTypeBar: true,
        sideBlend: true,
    },
    clearTops: {
        width: 343,
        height: 471,
        mask: 'frame.webp',
        typebarMask: 'typebar.webp',
        sidesMask: 'sides.webp',
        clearTops: true,
    },
};

function isUnsupportedLayout(card) {
    if (hasSpecialLayout(card)) return true;
    return UNSUPPORTED_ART_SIZES.has(card.artSize);
}

export default class DKAFrame extends CardFrame.with(
    ClearTops,
    Frame,
    PumaTypeBar,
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
        if (this.artSizeSettings.sideBlend) return 'puma.webp';
        return 'fullart.webp';
    }

    frameAssetMask(name) {
        return this.resolveAssetPath(`mask/frame/${name}`);
    }

    get clearTopsMaskUrl() {
        return this.frameAssetMask('clear_tops_dka2.webp');
    }

    get frameCutMasks() {
        const masks = super.frameCutMasks;
        if (!this.isClearTops) return masks;
        return [...masks, this.frameAssetMask('clear_tops_dka.webp')];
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
        const source = this.isClearTops
            ? this.ctx.maskImage(image, this.frameAssetMask('clear_tops.webp'))
            : image;
        return this.positionedBackground('dka-sides', source, sidesMask, SIDES_POSITION);
    }

    async resolvePumaTypeBar(card) {
        const bg = await super.resolvePumaTypeBar(card);
        if (!bg) return null;
        bg.style.backgroundPosition = TYPEBAR_POSITION;
        return bg;
    }

    async resolveClearTops() {
        if (!this.isClearTops) return null;
        const clear = this.ctx.maskImage(this.clearTopsFrameUrl, this.clearTopsMaskUrl);
        const masked = this.ctx.maskImage(clear, `${this.frameMaskFolder}/frame.webp`);
        return this.background('clear-tops', masked);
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

    maskNyxMain(image) {
        const main = this.ctx.maskImage(image, `${this.frameMaskFolder}/nyx_trim.webp`);
        if (this.artSizeSettings.sideBlend)
            return this.ctx.maskImage(main, this.resolveAssetPath('mask/trim/puma.webp'));
        if (this.isClearTops)
            return this.ctx.maskImage(main, this.frameAssetMask('clear_tops_dka.webp'));
        return main;
    }

    async resolveNyxTrim(card) {
        if (!this.showNyxTrim) return null;
        if (this.numTrims > 0) return super.resolveNyxTrim(card);
        this.numTrims += 1;
        const image = this.coloredBlend(this.nyxFolder, card, {
            ext: '.webp',
            blendMaskFolder: this.nyxBlendMaskFolder,
        });
        const main = await this.background('nyx-trim', this.maskNyxMain(image));
        if (this.artSizeSettings.sideBlend) return [main];
        const sidesSource = this.isClearTops
            ? this.ctx.maskImage(image, this.frameAssetMask('clear_tops.webp'))
            : image;
        return [
            main,
            await this.positionedBackground(
                'nyx-trim-sides', sidesSource, 'nyx_trim_sides.webp', NYX_SIDES_POSITION
            ),
        ];
    }
}
