import CardFrame from '../../Frame/src/CardFrame.js';
import Border from '../../Frame/src/mixins/Border.js';
import PT from '../../Frame/src/mixins/PT.js';
import TopFrame from './mixins/TopFrame.js';
import BottomFrame from './mixins/BottomFrame.js';
import StampBacking, {
    SECOND_COLOR_COORDS
} from '../../Frame/src/mixins/StampBacking.js';

export default class AftermathFrame extends CardFrame.with(
    TopFrame,
    BottomFrame,
    Border,
    PT,
    StampBacking,
) {
    static matches() {
        return true;
    }

    resolveAftermathAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    get artDimensions() {
        return {
            top: { width: 317, height: 117 },
            bottom: { width: 183, height: 107 }
        };
    }

    get footerOverBorder() {
        return true;
    }

    get borderMaskUrl() {
        return this.resolveAftermathAssetPath('mask/border/base.webp');
    }

    get stampBackingFolder() {
        const path = `element/stamp/${this.stampBackingSubfolder}`;
        return this.resolveAftermathAssetPath(path);
    }

    get stampBackingBlendCoords() {
        return SECOND_COLOR_COORDS;
    }

    resolveHalfFrame(side, half) {
        const frameFolder = this.resolveAftermathAssetPath(`frame/${side}`);
        const halfFrame = this.forSubcard(half);
        const image = halfFrame.coloredBlend(frameFolder, halfFrame.card, {
            ext: '.webp',
            blendMaskFolder: this.resolveAftermathAssetPath(`mask/${side}`),
            hasLandTemplates: true
        });
        return this.background(`${side}-frame`, image);
    }
}
