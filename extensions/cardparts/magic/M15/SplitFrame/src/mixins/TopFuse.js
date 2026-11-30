const TopFuseMixin = {
    async resolveTopFuse(card) {
        return this.resolveHalfFuse('top', card, 0);
    }
};

export default {
    group: 'top',
    resolve: 'resolveTopFuse',
    mixin: TopFuseMixin
};
