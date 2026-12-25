import StandardFrame from '../../Frame/src/StandardFrame.js';

export default class SplitHalf extends StandardFrame {
    resolveSplitAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    get frameId() {
        return 'split';
    }

    /* --- FRAME --- */
    get frameFolder() {
        return this.resolveSplitAssetPath(`frame/${this.frameSubfolder}`);
    }

    get frameSubfolder() {
        return 'split';
    }

    get frameBlendMaskFolder() {
        return this.resolveSplitAssetPath(`mask/${this.frameSubfolder}`);
    }

    /* --- BORDER --- */
    async resolveBorder() {
        return null;
    }
}
