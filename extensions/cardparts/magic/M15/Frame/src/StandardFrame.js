import CardFrame from './CardFrame.js';
import Frame from './mixins/Frame.js';
import ClearTops from './mixins/ClearTops.js';
import PumaTypeBar from './mixins/PumaTypeBar.js';
import TrimMasks from './mixins/TrimMasks.js';
import Crowns from './mixins/Crowns.js';
import VehicleTrim from './mixins/VehicleTrim.js';
import DraftTrim from './mixins/DraftTrim.js';
import SnowTrim from './mixins/SnowTrim.js';
import Border from './mixins/Border.js';
import Scrolls from './mixins/Scrolls.js';
import MiracleTrim from './mixins/MiracleTrim.js';
import SpreeCorner from './mixins/SpreeCorner.js';
import Node from './mixins/Node.js';
import Levels from './mixins/Levels.js';
import Prototype from './mixins/Prototype.js';
import PT from './mixins/PT.js';
import LevelPTs from './mixins/LevelPTs.js';
import NyxTrim from './mixins/NyxTrim.js';
import PathTrim from './mixins/PathTrim.js';
import Alias from './mixins/Alias.js';
import StampNotch from './mixins/StampNotch.js';
import StampNotchFaces from './mixins/StampNotchFaces.js';

export default class StandardFrame extends CardFrame.with(
    Frame,
    ClearTops,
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
    SpreeCorner,
    MiracleTrim,
    Levels,
    Prototype,
    Alias,
    PT,
    LevelPTs,
    StampNotch,
    StampNotchFaces,
) {
    static matches() {
        return true;
    }

    /* -- CROWNS -- */
    get crownMasks() {
        const masks = super.crownMasks;
        if (this.card.artSize === 'borderless' && this.showMiracleTrim)
            masks.push(this.resolveAssetPath('mask/frame/crown_miracle_borderless.webp'));
        return masks;
    }
}
