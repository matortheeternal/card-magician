import BorderlessFrame from '../../Frame/src/BorderlessFrame.js';

const ART_SIZE = { width: 375, height: 523, expanded: true };

export default class BorderlessSagaFrame extends BorderlessFrame {
    static matches(card) {
        return card.artSize === 'borderless';
    }

    get artSizes() {
        return { borderless: ART_SIZE };
    }

    resolveSagaAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    /* --- BORDER --- */
    get borderMaskUrl() {
        const shape = this.stampShape ?? 'standard';
        return this.resolveSagaAssetPath(`borderless/mask/border/${shape}.webp`);
    }

    /* --- FRAME --- */
    get frameId() {
        return 'borderlessSaga';
    }

    get lookFolder() {
        return 'borderless dark';
    }

    get isNotched() {
        return Boolean(this.card.showNotchPT);
    }

    get frameShape() {
        return this.isNotched ? 'notched' : 'standard';
    }

    get frameFolder() {
        return this.resolveSagaAssetPath(`borderless/frame/${this.frameShape}`);
    }

    get showScrolls() {
        return false;
    }

    get frameBlendMaskFolder() {
        return null;
    }

    get frameCutMasks() {
        return [];
    }

    /* --- NAME BAR --- */
    get nameBarMaskFolders() {
        return [this.nodeBlendMaskFolder];
    }

    get nameShape() {
        return this.showNode ? this.nodeSubfolder : 'flat';
    }

    get nameFolder() {
        return this.resolveSagaAssetPath(`borderless/name/${this.nameShape}`);
    }

    get nodeBlendMaskFolder() {
        if (this.showNode) return super.nodeBlendMaskFolder;
        return this.resolveSagaAssetPath('borderless/mask/flat');
    }

    async resolveNode(card) {
        const image = this.coloredBlend(this.nameFolder, card, {
            ext: '.webp',
            blendMaskFolder: this.nodeBlendMaskFolder,
            hasLandTemplates: this.frameHasLandTemplates,
            hasClearVariant: true
        });
        return this.background(`name-${this.nameShape.replace('_', '-')}`, image);
    }
}
