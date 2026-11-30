const BottomFuseMixin = {
    async resolveBottomFuse(card) {
        return this.resolveHalfFuse('bottom', card, 1);
    }
};

export default {
    group: 'bottom',
    resolve: 'resolveBottomFuse',
    mixin: BottomFuseMixin
};
