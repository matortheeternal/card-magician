const BookmarkStripeMixin = {
    get showBookmarkStripe() {
        return this.isTwoColor(this.card);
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
