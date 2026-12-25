import EighthCardFrame from '../../Frame/src/EighthCardFrame.js';

export default class EighthEmblemFrame extends EighthCardFrame {
    static matches() {
        return true;
    }

    resolveEmblemAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    get frameId() {
        return 'emblem';
    }

    get artDimensions() {
        return { width: 320, height: 390 };
    }

    async resolveFrame() {
        return this.background(this.frameId, this.resolveEmblemAssetPath('frame.webp'));
    }

    async resolvePt() {
        return null;
    }

    get hasLightFooter() {
        return false;
    }
}
