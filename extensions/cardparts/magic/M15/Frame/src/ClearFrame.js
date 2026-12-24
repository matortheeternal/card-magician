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
import StampNotchFaces from './mixins/StampNotchFaces.js';
import ART_SIZES from './artSizes.js';

const CLEAR_ART_SIZES = {
    ...ART_SIZES,
    frameless: { ...ART_SIZES.frameless, mask: 'clear.webp' },
    clearTops: { ...ART_SIZES.clearTops, mask: 'clear.webp', clearTops: false },
};

export default class ClearFrame extends CardFrame.with(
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
    StampNotchFaces,
) {
    static matches(card) {
        return card.frame === 'clear';
    }

    coloredBlend(folder, card, options = {}) {
        if (options.hasClearVariant) return `${folder}/x.webp`;
        return super.coloredBlend(folder, card, options);
    }

    get artSizes() {
        return CLEAR_ART_SIZES;
    }

    /* --- FRAME --- */
    get frameSubfolder() {
        if (this.card.isFrontDFC?.() && this.card.isTransform?.())
            return 'notched';
        return 'standard';
    }

    get frameId() {
        return 'clear';
    }

    /* --- CROWN --- */
    get crownFolder() {
        return this.resolveAssetPath(`element/crown/${this.crownSubfolder}`);
    }

    /* --- MIRACLE --- */
    get miracleSubfolder() {
        return 'standard';
    }
}
