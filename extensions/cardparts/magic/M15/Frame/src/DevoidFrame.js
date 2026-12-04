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
import Alias from './mixins/Alias.js';
import StampBacking from './mixins/StampBacking.js';

export default class DevoidFrame extends CardFrame.with(
    Frame,
    TrimMasks,
    VehicleTrim,
    SnowTrim,
    NyxTrim,
    DraftTrim,
    Border,
    Scrolls,
    Node,
    Crowns,
    MiracleTrim,
    Alias,
    PT,
    StampBacking,
) {
    static matches(card) {
        return card.frame === 'devoid';
    }

    get artDimensions() {
        if (this.card.artSize === 'frameless')
            return { width: 343, height: 429 };
        return super.artDimensions;
    }

    /* --- FRAME --- */
    get frameExt() {
        return '.png';
    }

    get frameHasLandTemplates() {
        return false;
    }

    get frameFolder() {
        return this.resolveAssetPath('frame/devoid');
    }

    maskFrame(imageUrl) {
        if (this.card.artSize !== 'frameless')
            return super.maskFrame(imageUrl);
        const maskUrl = this.resolveAssetPath('mask/frame/clear.png');
        return this.ctx.maskImage(imageUrl, maskUrl);
    }

    get frameId() {
        return 'devoid';
    }

    /* --- TRIM MASKS --- */
    get devoidTrimMaskUrl() {
        return this.resolveAssetPath('mask/trim/devoid.png');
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
            masks.push('mask/crown/expanded_alias.png');
        return masks;
    }
}
