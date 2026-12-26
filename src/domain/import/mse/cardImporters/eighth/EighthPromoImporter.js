import EighthMainImporter from './EighthMainImporter.js';

export default class EighthPromoImporter extends EighthMainImporter {
    static expectedStylesheet = 'new-promo';
    static expectedVersion = '2024-05-29';

    get frame() {
        return 'promo';
    }
}
