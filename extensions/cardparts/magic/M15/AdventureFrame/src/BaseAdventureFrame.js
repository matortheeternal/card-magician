import CardFrame from '../../Frame/src/CardFrame.js';
import Frame from '../../Frame/src/mixins/Frame.js';
import PumaTypeBar from '../../Frame/src/mixins/PumaTypeBar.js';
import TrimMasks from '../../Frame/src/mixins/TrimMasks.js';
import VehicleTrim from '../../Frame/src/mixins/VehicleTrim.js';
import SnowTrim from '../../Frame/src/mixins/SnowTrim.js';
import DraftTrim from '../../Frame/src/mixins/DraftTrim.js';
import Border from '../../Frame/src/mixins/Border.js';
import Scrolls from '../../Frame/src/mixins/Scrolls.js';
import Node from '../../Frame/src/mixins/Node.js';
import Crowns from '../../Frame/src/mixins/Crowns.js';
import MiracleTrim from '../../Frame/src/mixins/MiracleTrim.js';
import PT from '../../Frame/src/mixins/PT.js';
import NyxTrim from '../../Frame/src/mixins/NyxTrim.js';
import PathTrim from '../../Frame/src/mixins/PathTrim.js';
import StampBacking from '../../Frame/src/mixins/StampBacking.js';
import STAMP_FACE_VARIANTS from '../../Frame/src/mixins/stampFaceVariants.js';
import ART_SIZES from '../../Frame/src/artSizes.js';
import { resolvePageLayout } from './pageLayout.js';

const ADVENTURE_ART_SIZES = { standard: ART_SIZES.standard, puma: ART_SIZES.puma };

export default class BaseAdventureFrame extends CardFrame.with(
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
    PT,
    StampBacking,
) {
    resolveAdventureAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    get artSizes() {
        return ADVENTURE_ART_SIZES;
    }

    /* --- FRAME --- */
    get isReversed() {
        return resolvePageLayout(this.card).isReversed;
    }

    get frameId() {
        return this.isReversed ? 'reversed' : 'adventure';
    }

    /* --- STAMP --- */
    get stampBackingRoot() {
        return super.stampBackingFolder;
    }

    get stampBackingFolder() {
        const variant = STAMP_FACE_VARIANTS[this.frameSubfolder];
        return variant ? `${this.stampBackingRoot}/${variant}` : this.stampBackingRoot;
    }
}
