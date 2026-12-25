import SplitHalf from './SplitHalf.js';

const FUSE_BLEND_COORDS = {
    bottom: [0.2, 0, 0.3, 0],
    top: [0.7, 0, 0.8, 0],
};

export default class FusedSplitHalf extends SplitHalf {
    get frameId() {
        return 'fused';
    }

    get side() {
        return this.card.id;
    }

    get frameSubfolder() {
        return `fused_${this.side}`;
    }

    get fuseBlendCoords() {
        return this.isVerticalHybrid ? null : FUSE_BLEND_COORDS[this.side];
    }

    get fuseImage() {
        return this.coloredBlend(this.resolveSplitAssetPath('element/fuse'), this.card, {
            ext: '.webp',
            blendMaskFolder: this.resolveSplitAssetPath('mask/fuse'),
            blendCoords: this.fuseBlendCoords,
            hasLandTemplates: true
        });
    }
}
