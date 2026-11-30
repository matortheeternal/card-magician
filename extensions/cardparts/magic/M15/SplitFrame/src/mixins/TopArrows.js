const TopArrowsMixin = {
    async resolveTopArrows(card) {
        return this.resolveHalfArrows('top', card.top);
    }
};

export default {
    group: 'top',
    resolve: 'resolveTopArrows',
    mixin: TopArrowsMixin
};
