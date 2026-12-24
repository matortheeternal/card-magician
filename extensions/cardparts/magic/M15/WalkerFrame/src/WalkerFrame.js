import BaseWalkerFrame from './BaseWalkerFrame.js';
import Frame from '../../Frame/src/mixins/Frame.js';
import TrimMasks from '../../Frame/src/mixins/TrimMasks.js';
import Border from '../../Frame/src/mixins/Border.js';
import Node from '../../Frame/src/mixins/Node.js';
import isNotched from '../../Frame/src/isNotched.js';
import WalkerAbilities from './WalkerAbilities.js';
import StampNotch from '../../Frame/src/mixins/StampNotch.js';

export default class WalkerFrame extends BaseWalkerFrame.with(
    Frame,
    TrimMasks,
    Border,
    Node,
    WalkerAbilities,
    StampNotch,
) {
    static matches() {
        return true;
    }

    get artDimensions() {
        return { width: 316, height: 429 };
    }

    // --- FRAME ---
    get hasNotchedFrame() {
        return isNotched(this.card);
    }

    get frameVariant() {
        if (this.card.isBackDFC?.()) return `back/${this.frameHeight}`;
        return this.hasNotchedFrame ? `notched/${this.frameHeight}` : this.frameHeight;
    }

    get frameMaskFolder() {
        return this.resolveWalkerAssetPath(`mask/frame mask/${this.frameHeight}`);
    }

    get frameMaskFilename() {
        return this.hasNotchedFrame ? 'notched.webp' : 'base.webp';
    }

    get frameBlendMaskFolder() {
        const folder = this.hasNotchedFrame ? 'notched/' : '';
        return this.resolveWalkerAssetPath(
            `mask/frame blend mask/${folder}${this.frameHeight}`
        );
    }

    get frameFolder() {
        return this.resolveWalkerAssetPath(`frame/${this.frameVariant}`);
    }

    resolveStampNotchAssetPath(path) {
        return this.resolveWalkerAssetPath(path);
    }

    get stampNotchFill() {
        return `${this.stampNotchShapeFolder}/fill/${this.frameHeight}/base.webp`;
    }
}
