const NodeMixin = {
    get showNode() {
        return this.card.isDFC() || this.card.hasFaceSymbol?.();
    },

    get nodeSubfolder() {
        return 'standard';
    },

    get nodeFolder() {
        return this.resolveAssetPath(`element/node/${this.nodeSubfolder}`);
    },

    get nodeBlendMaskFolder() {
        return this.resolveAssetPath(`mask/node`);
    },

    async resolveNode(card) {
        if (!this.showNode) return null;
        const image = this.isClearTops
            ? this.resolveAssetPath('element/node/standard/x.webp')
            : this.coloredBlend(this.nodeFolder, card, {
                ext: '.png',
                blendMaskFolder: this.nodeBlendMaskFolder,
                hasClearVariant: true
            });
        return this.background('node', image);
    },
};

export default {
    group: 'frame',
    resolve: 'resolveNode',
    mixin: NodeMixin
};
