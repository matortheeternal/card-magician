import BaseWalkerFrame from './BaseWalkerFrame.js';
import Frame from '../../Frame/src/mixins/Frame.js';
import TrimMasks from '../../Frame/src/mixins/TrimMasks.js';
import Border from '../../Frame/src/mixins/Border.js';
import Node from '../../Frame/src/mixins/Node.js';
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
    get frameMaskFolder() {
        return this.resolveWalkerAssetPath(`mask/frame mask/${this.frameHeight}`);
    }

    get frameMaskFilename() {
        return 'base.webp';
    }

    get frameBlendMaskFolder() {
        return this.resolveWalkerAssetPath(`mask/frame blend mask/${this.frameHeight}`);
    }

    get frameFolder() {
        const subfolder = this.card.isBackDFC?.()
            ? `back/${this.frameHeight}`
            : this.frameHeight;
        return this.resolveWalkerAssetPath(`frame/${subfolder}`);
    }

    resolveStampNotchAssetPath(path) {
        return this.resolveWalkerAssetPath(path);
    }

    get stampNotchFill() {
        const fill = `fill/${this.frameHeight}/${this.frameMaskFilename}`;
        return `${this.stampNotchShapeFolder}/${fill}`;
    }
}
