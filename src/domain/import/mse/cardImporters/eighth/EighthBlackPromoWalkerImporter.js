import EighthWalkerImporter from './EighthWalkerImporter.js';

export default class EighthBlackPromoWalkerImporter extends EighthWalkerImporter {
    static expectedStylesheet = 'new-planeswalker-promo-black';
    static expectedVersion = '2024-05-30';

    get frame() {
        return 'blackPromo';
    }
}
