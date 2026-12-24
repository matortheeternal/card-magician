const BookEdgesMixin = {
    async resolveBookEdges(card) {
        const folder = this.resolveAdventureAssetPath('book/edges');
        const image = this.coloredBlend(folder, card, {
            ext: '.webp',
            blendMaskFolder: this.resolveAdventureAssetPath('mask/book'),
            hasLandTemplates: true
        });
        return this.background('book-edges', image);
    }
};

export default {
    group: 'frame',
    resolve: 'resolveBookEdges',
    mixin: BookEdgesMixin
};
