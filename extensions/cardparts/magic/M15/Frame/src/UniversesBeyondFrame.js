import StandardFrame from './StandardFrame.js';

const UB_CROWN_STYLES = new Set(['standard', 'nyx']);

export default class UniversesBeyondFrame extends StandardFrame {
    static matches(card) {
        if (card.isDFC?.()) return false;
        return card.ubStyle === 'standard';
    }

    get frameSubfolder() {
        return 'beyond';
    }

    get crownFolder() {
        if (this.isExpanded)
            return this.resolveAssetPath('element/crown/beyond_borderless');
        if (!UB_CROWN_STYLES.has(this.card.crownStyle))
            return super.crownFolder;
        return this.resolveAssetPath('element/crown/beyond');
    }

    get crownBlendMaskSubfolder() {
        if (this.isExpanded || UB_CROWN_STYLES.has(this.card.crownStyle))
            return 'standard';
        return super.crownBlendMaskSubfolder;
    }

    get ptSubfolder() {
        if (this.card.isStation?.()) return super.ptSubfolder;
        return 'beyond';
    }

    getPtPath(card) {
        if (this.showVehicleTrim && !this.card.isStation?.())
            return `${this.ptFolder}/v.png`;
        return super.getPtPath(card);
    }

    get stampNotchSubfolder() {
        return `${this.stampNotchShape}/beyond`;
    }

    get stampNotchMaskUrl() {
        const path = `mask/stamp notch/${this.stampNotchShape}.webp`;
        return this.resolveStampNotchAssetPath(path);
    }
}
