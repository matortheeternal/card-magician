import EighthMainImporter from './EighthMainImporter.js';

export default class EighthDKAImporter extends EighthMainImporter {
    static expectedStylesheet = 'new-promo-dka';
    static expectedVersion = '2024-05-29';

    get frame() {
        return 'dka';
    }
}
