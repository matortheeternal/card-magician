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
import ART_SIZES from './artSizes.js';

const DEVOID_ART_SIZES = {
    ...ART_SIZES,
    frameless: { ...ART_SIZES.frameless, height: 429, mask: 'clear.webp' },
};

export default class DevoidFrame extends CardFrame.with(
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
        return card.frame === 'devoid';
    }

    get artSizes() {
        return DEVOID_ART_SIZES;
    }

    /* --- FRAME --- */
    get frameExt() {
        return '.webp';
    }

    get frameHasLandTemplates() {
        return false;
    }

    get frameFolder() {
        return this.resolveAssetPath('frame/devoid');
    }

    get frameId() {
        return 'devoid';
    }

    /* --- TRIM MASKS --- */
    get devoidTrimMaskUrl() {
        return this.resolveAssetPath('mask/trim/devoid.webp');
    }

    maskTrim(imageUrl) {
        const maskedImg = super.maskTrim(imageUrl);
        if (!this.card.otherFrameOptions.avoidCoveringDevoid) return maskedImg;
        return this.ctx.maskImage(maskedImg, this.devoidTrimMaskUrl);
    }

    /* --- CROWN --- */
    get crownMasks() {
        const masks = super.crownMasks;
        if (this.card.hasAlias?.())
            masks.push('mask/crown/expanded_alias.webp');
        return masks;
    }
}
