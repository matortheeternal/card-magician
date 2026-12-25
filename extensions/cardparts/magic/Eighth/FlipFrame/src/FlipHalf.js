import StandardFrame from '../../Frame/src/StandardFrame.js';

export default class FlipHalf extends StandardFrame {
    resolveFlipAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    get frameId() {
        return 'flip';
    }

    /* --- FRAME --- */
    get frameFolder() {
        return this.resolveFlipAssetPath(`frame/${this.card.id}`);
    }

    get frameBlendMaskFolder() {
        return this.resolveFlipAssetPath(`mask/${this.card.id}`);
    }

    /* --- BORDER --- */
    async resolveBorder() {
        return null;
    }

    /* --- PT --- */
    get ptFolder() {
        return this.resolveFlipAssetPath('element/pt/standard');
    }
}
