import CardFrame from './CardFrame.js';
import Frame from './mixins/Frame.js';
import ClearTops from './mixins/ClearTops.js';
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

export default class InvertedFrame extends CardFrame.with(
    Frame,
    ClearTops,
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
        return card.frame === 'inverted';
    }

    /* --- FRAME --- */
    get frameExt() {
        return '.webp';
    }

    get frameFolder() {
        return this.resolveAssetPath('frame/inverted');
    }

    get frameId() {
        return 'inverted';
    }

    /* --- STAMP NOTCH --- */
    get stampNotchVariant() {
        return 'inverted';
    }
}
