const BottomArrowsMixin = {
    async resolveBottomArrows(card) {
        return this.resolveHalfArrows('bottom', card.bottom);
    }
};

export default {
    group: 'bottom',
    resolve: 'resolveBottomArrows',
    mixin: BottomArrowsMixin
};
