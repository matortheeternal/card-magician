import BorderlessFrame from './BorderlessFrame.js';
import hasSpecialLayout from './hasSpecialLayout.js';

export default class BorderlessTintedFrame extends BorderlessFrame {
    static matches(card) {
        return card.frame === 'borderlessTinted' && !hasSpecialLayout(card);
    }

    get frameId() {
        return 'borderlessTinted';
    }

    get lookFolder() {
        return 'borderless tinted';
    }

    get ptSubfolder() {
        return 'borderless_tinted';
    }

    get hasOtherBars() {
        return this.useMulticolorBlend || this.useHybridBlend;
    }

    get useArtifactBlend() {
        if (!super.useArtifactBlend) return false;
        return !(this.hasOtherBars && this.blendMaskFolder === this.nodeBlendMaskFolder);
    }

    get artifactBlendMaskUrl() {
        if (this.blendMaskFolder !== this.frameBlendMaskFolder)
            return super.artifactBlendMaskUrl;
        const name = this.hasOtherBars ? 'blend_artifact_multicolor' : 'blend_artifact';
        return `${this.blendMaskFolder}/${this.shapedName(name)}.webp`;
    }
}
