import ClassicCardFrame from './ClassicCardFrame.js';

export default class ShiftedBackPanels extends ClassicCardFrame {
    get frameBlendMaskFolder() {
        return this.resolveAssetPath('mask/shifted');
    }

    get panelMaskFolder() {
        return this.resolveAssetPath('mask/shifted_back');
    }

    get trimMaskUrl() {
        return `${this.panelMaskFolder}/trim.webp`;
    }

    get useArtifactBlend() {
        return false;
    }

    resolveImage(card) {
        return this.coloredBlend(this.resolveAssetPath('frame/shifted_back'), card, {
            ext: '.webp',
            blendMaskFolder: this.panelMaskFolder,
            hasLandTemplates: true
        });
    }
}
