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
import activeTextStructure from './activeTextStructure.js';

const PLANESHIFTED_COLORS = new Set(['w', 'u', 'b', 'r', 'g']);

function isUnsupportedType(card, identity) {
    return card.isLand?.() || identity.isLand()
        || card.isArtifact?.() || identity.isArtifact()
        || identity.isColorless() || identity.isMulticolor();
}

function hasSupportedColors(identity) {
    const { colors } = identity;
    if (colors.length === 1) return PLANESHIFTED_COLORS.has(colors[0].char);
    if (colors.length === 2 && identity.isHybrid())
        return colors.every(c => PLANESHIFTED_COLORS.has(c.char));
    return false;
}

export default class PlaneshiftedFrame extends CardFrame.with(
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
        if (card.frame !== 'planeshifted') return false;
        const identity = card.colorIdentity;
        if (!identity || isUnsupportedType(card, identity)) return false;
        return hasSupportedColors(identity);
    }

    /* --- FRAME --- */
    get frameExt() {
        return '.webp';
    }

    get frameSubfolder() {
        return 'planeshifted';
    }

    get frameHasLandTemplates() {
        return false;
    }

    get frameId() {
        return 'planeshifted';
    }

    get useHybridBlend() {
        return false;
    }

    /* --- NYX TRIM --- */
    get nyxSubfolder() {
        return this.card.nyxStyle === 'standard' ? 'shifted' : super.nyxSubfolder;
    }

    /* --- MIRACLE TRIM --- */
    get miracleSubfolder() {
        return this.card.isSnow?.() ? 'snow' : 'shifted';
    }

    /* --- NODE --- */
    get nodeSubfolder() {
        return 'shifted';
    }

    /* --- CROWNS --- */
    get crownFolder() {
        if (this.isExpanded) return super.crownFolder;
        const subfolder = this.crownSubfolder;
        if (subfolder.startsWith('brawl')) return super.crownFolder;
        return this.resolveAssetPath(`element/crown/shifted/${subfolder}`);
    }

    get crownBlendMaskSubfolder() {
        const subfolder = this.crownSubfolder;
        if (subfolder.startsWith('brawl')) return super.crownBlendMaskSubfolder;
        return `shifted/${subfolder}`;
    }

    /* --- ALIAS --- */
    get aliasSubfolder() {
        return 'shifted';
    }

    /* --- PT --- */
    get ptSubfolder() {
        if (activeTextStructure(this.card) === 'station') return super.ptSubfolder;
        return 'planeshifted';
    }

    getPtPath(card) {
        if (this.showVehicleTrim || activeTextStructure(this.card) === 'station')
            return super.getPtPath(card);
        if (card.colorIdentity.isHybrid()) {
            const { colors } = card.colorIdentity;
            const [c1, c2] = this.getHybridOrder(card, colors[0].char, colors[1].char);
            return this.ctx.linearBlend(
                `${this.ptFolder}/${c1}.png`,
                `${this.ptFolder}/${c2}.png`,
                0.4, 0, 0.6, 0
            );
        }
        return super.getPtPath(card);
    }

    /* --- STAMP NOTCH --- */
    get stampNotchVariant() {
        return 'shifted';
    }
}
