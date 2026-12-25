const TombstoneMixin = {
    get showTombstone() {
        return Boolean(this.card.tombstone) && !this.hasRing;
    },

    async resolveTombstone() {
        if (!this.showTombstone) return null;
        const image = this.resolveAssetPath('element/tombstone.webp');
        return this.background('tombstone', image);
    },
};

export default {
    group: 'frame',
    resolve: 'resolveTombstone',
    mixin: TombstoneMixin
};
