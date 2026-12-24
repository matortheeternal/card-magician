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

    get artifactBlendMaskUrl() {
        if (this.blendMaskFolder !== this.frameBlendMaskFolder)
            return super.artifactBlendMaskUrl;
        const hasOtherBars = this.useMulticolorBlend || this.useHybridBlend;
        const name = hasOtherBars ? 'blend_artifact_multicolor' : 'blend_artifact';
        const suffix = this.stampShape ? `_${this.stampShape}` : '';
        return `${this.blendMaskFolder}/${name}${suffix}.webp`;
    }
}
