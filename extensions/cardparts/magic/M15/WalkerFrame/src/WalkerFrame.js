import CardFrame from '../../Frame/src/CardFrame.js';
import Frame from '../../Frame/src/mixins/Frame.js';
import TrimMasks from '../../Frame/src/mixins/TrimMasks.js';
import Border from '../../Frame/src/mixins/Border.js';
import Node from '../../Frame/src/mixins/Node.js';
import WalkerAbilities from './WalkerAbilities.js';
import StampNotch from '../../Frame/src/mixins/StampNotch.js';

export default class WalkerFrame extends CardFrame.with(
    Frame,
    TrimMasks,
    Border,
    Node,
    WalkerAbilities,
    StampNotch,
) {
    get frameExt() {
        return '.webp';
    }

    static matches() {
        return true;
    }

    get artDimensions() {
        return { width: 316, height: 429 };
    }

    resolveWalkerAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    // --- FRAME ---
    get frameHeight() {
        return this.card.isTall?.() ? 'tall' : 'normal';
    }

    get frameMaskFolder() {
        return this.resolveWalkerAssetPath(`mask/frame mask/${this.frameHeight}`);
    }

    get frameMaskFilename() {
        // tall walkers don't support fullart
        if (this.frameHeight === 'tall')
            return 'base.webp';
        return this.card.artSize === 'borderless' ? 'full.webp' : 'base.webp';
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

    get stampNotchSubfolder() {
        return this.stampNotchShape;
    }

    resolveStampNotchAssetPath(path) {
        return this.resolveWalkerAssetPath(path);
    }

    get stampNotchFill() {
        const fill = `fill/${this.frameHeight}/${this.frameMaskFilename}`;
        return `${this.stampNotchFolder}/${fill}`;
    }
}
