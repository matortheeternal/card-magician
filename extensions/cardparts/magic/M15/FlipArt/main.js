import ArtModule from '../Art/main.js';

export default class FlipArtModule extends ArtModule {
    defaultImage(name) {
        return new URL(`../Art/assets/${name}.jpg`, import.meta.url).pathname;
    }

    getDefaultImage(card) {
        return super.getDefaultImage(card.top);
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card.top, ['colorIdentity', 'superType'],
              () => this.updateDefaultImage(card));
    }
}
