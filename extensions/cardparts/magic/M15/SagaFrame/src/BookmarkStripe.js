const BookmarkStripeMixin = {
    get showBookmarkStripe() {
        const colors = this.card.colorIdentity.colors;
        return colors.length === 2;
    },

    async resolveBookmarkStripe() {
        if (!this.showBookmarkStripe) return null;
        const image = this.resolveSagaAssetPath('bookmark/stripe.webp');
        const id = this.isNotched ? 'bookmark-stripe-notched' : 'bookmark-stripe';
        return this.background(id, image);
    },
};

export default {
    group: 'frame',
    resolve: 'resolveBookmarkStripe',
    mixin: BookmarkStripeMixin
};
