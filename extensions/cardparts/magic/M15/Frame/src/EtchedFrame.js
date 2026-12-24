import CardFrame from './CardFrame.js';
import Frame from './mixins/Frame.js';
import Border from './mixins/Border.js';
import Scrolls from './mixins/Scrolls.js';
import Node from './mixins/Node.js';
import Crowns from './mixins/Crowns.js';
import SnowTrim from './mixins/SnowTrim.js';
import NyxTrim from './mixins/NyxTrim.js';
import Alias from './mixins/Alias.js';
import PT from './mixins/PT.js';
import hasSpecialLayout from './hasSpecialLayout.js';

const STAMP_SHAPES = new Set(['round', 'triangle']);
const INNER_CROWN_STYLES = new Set(['nyx', 'companion']);

export default class EtchedFrame extends CardFrame.with(
    Border,
    Frame,
    Scrolls,
    Node,
    Crowns,
    SnowTrim,
    NyxTrim,
    Alias,
    PT,
) {
    static matches(card) {
        return card.frame === 'etched' && !hasSpecialLayout(card);
    }

    get artSizes() {
        return { etched: { width: 316, height: 231 } };
    }

    get artSize() {
        return 'etched';
    }

    get isBeyond() {
        return this.card.ubStyle === 'standard';
    }

    get stampShape() {
        const shape = this.card.resolvedStamp?.backing;
        return STAMP_SHAPES.has(shape) ? shape : 'standard';
    }

    /* --- COLORS --- */
    get colorCount() {
        return this.card.colorIdentity?.colors?.length ?? 0;
    }

    get isColorlessLand() {
        return this.isLand && this.isWithoutColor;
    }

    get useLandHybridBlend() {
        return Boolean(this.blendMaskFolder)
            && this.isLand
            && !this.addsAnyColor(this.card)
            && this.card.hybridBlendStyle !== 'hybrid'
            && [1, 2].includes(this.colorCount);
    }

    get outlineBlendMaskFolder() {
        return this.resolveAssetPath('mask/etched outline');
    }

    coloredBlend(folder, card, options) {
        const hasLandTemplates = options.hasLandTemplates && this.isColorlessLand;
        return super.coloredBlend(folder, card, { ...options, hasLandTemplates });
    }

    /* --- BORDER --- */
    get footerOverBorder() {
        return true;
    }

    get borderMaskFilename() {
        const suffix = this.showCrown ? '_crown' : '';
        return `etched_${this.stampShape}${suffix}.webp`;
    }

    /* --- FRAME --- */
    get frameId() {
        return 'etched';
    }

    get frameSubfolder() {
        const look = this.isBeyond ? 'etched beyond' : 'etched';
        return `${look}/${this.stampShape}`;
    }

    get frameBlendMaskFolder() {
        return this.resolveAssetPath('mask/etched');
    }

    get artifactBlendMaskUrl() {
        if (this.blendMaskFolder !== this.frameBlendMaskFolder)
            return super.artifactBlendMaskUrl;
        return `${this.blendMaskFolder}/blend_artifact_${this.stampShape}.webp`;
    }

    get frameMaskFilename() {
        return 'etched_crown.webp';
    }

    maskFrame(image) {
        return this.showCrown ? super.maskFrame(image) : image;
    }

    /* --- TRIMS --- */
    get snowFolder() {
        return this.resolveAssetPath('element/snow etched');
    }

    get snowBlendMaskFolder() {
        return this.outlineBlendMaskFolder;
    }

    get nyxSubfolder() {
        return 'etched';
    }

    get nyxBlendMaskFolder() {
        return this.outlineBlendMaskFolder;
    }

    maskTrim(image) {
        return image;
    }

    /* --- CROWN --- */
    get crownSubfolder() {
        const style = this.card.crownStyle;
        return INNER_CROWN_STYLES.has(style) ? `etched ${style}` : 'etched';
    }

    get crownBlendMaskFolder() {
        return this.outlineBlendMaskFolder;
    }

    /* --- P/T --- */
    get ptSubfolder() {
        return this.isBeyond ? 'etched_beyond' : 'etched';
    }

    get showVehicleTrim() {
        return this.card.vehicleStyle === 'standard';
    }

    getPtKey(card) {
        if (this.isArtifact && this.colorCount < 2) return 'a';
        return super.getPtKey(card);
    }

    getPtPath(card) {
        if (this.showVehicleTrim) return `${this.ptFolder}/v.png`;
        return super.getPtPath(card);
    }
}
