import StandardFrame from './StandardFrame.js';
import BeyondSymbol from './mixins/BeyondSymbol.js';
import isNotched from './isNotched.js';
import activeTextStructure from './activeTextStructure.js';

const UB_CROWN_STYLES = new Set(['standard', 'nyx']);

export default class UniversesBeyondFrame extends StandardFrame.with(BeyondSymbol) {
    static matches(card) {
        return card.ubStyle === 'standard';
    }

    get hasNotchedFrame() {
        return isNotched(this.card);
    }

    get frameSubfolder() {
        if (this.card.isBackDFC?.()) return 'beyond_back';
        return this.hasNotchedFrame ? 'beyond_notched' : 'beyond';
    }

    getLandBlendKey({ hasLandTemplates }) {
        const key = this.hybridBlendKey;
        return key === 'c' && hasLandTemplates ? 'cl' : key;
    }

    get beyondCrownSubfolder() {
        const crown = this.isExpanded ? 'beyond_borderless' : 'beyond';
        return this.card.crownStyle === 'nyx' ? `${crown}_nyx` : crown;
    }

    get crownFolder() {
        if (!this.isExpanded && !UB_CROWN_STYLES.has(this.card.crownStyle))
            return super.crownFolder;
        return this.resolveAssetPath(`element/crown/${this.beyondCrownSubfolder}`);
    }

    get crownBlendMaskSubfolder() {
        if (this.isExpanded || UB_CROWN_STYLES.has(this.card.crownStyle))
            return 'standard';
        return super.crownBlendMaskSubfolder;
    }

    get ptSubfolder() {
        if (activeTextStructure(this.card) === 'station') return super.ptSubfolder;
        return this.card.isBackDFC?.() ? 'beyond_back' : 'beyond';
    }

    getPtPath(card) {
        if (this.showVehicleTrim && activeTextStructure(this.card) !== 'station')
            return `${this.ptFolder}/v.png`;
        return super.getPtPath(card);
    }

    get stampNotchVariant() {
        return 'beyond';
    }

    topElementBlend(element, folder, card, options) {
        if (this.isClearTops && (element === 'node' || element === 'crown'))
            return `${folder}/c${options.ext}`;
        return super.topElementBlend(element, folder, card, options);
    }
}
