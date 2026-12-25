import { oppositeCoords } from '../blendCoords.js';

const LAYER_BLENDS = {
    text: [0.26, 0, 0.32, 0],
    strip: [0.4, 0, 0.6, 0],
    page: [0.61, 0, 0.81, 0]
};

const PreparedPagesMixin = {
    preparedBlendCoords(layer) {
        if (this.isVerticalHybrid) return null;
        const coords = LAYER_BLENDS[layer];
        return this.isReversed ? coords : oppositeCoords(coords);
    },

    resolvePreparedLayer(layer, card, options) {
        const folder = this.resolveAdventureAssetPath(`prepared/${layer}`);
        const image = this.coloredBlend(folder, card, {
            ext: '.webp',
            blendCoords: this.preparedBlendCoords(layer),
            ...options
        });
        return this.background(`prepared-${layer}`, image);
    },

    resolvePreparedPages(card) {
        const masksOf = layer => ({
            blendMaskFolder: this.resolveAdventureAssetPath(`mask/prepared/${layer}`)
        });
        return Promise.all([
            this.resolvePreparedLayer('text', card),
            this.resolvePreparedLayer('strip', card, masksOf('strip')),
            this.resolvePreparedLayer('page', card.adventure, masksOf('page'))
        ]);
    }
};

export default {
    group: 'frame',
    resolve: 'resolvePreparedPages',
    mixin: PreparedPagesMixin
};
