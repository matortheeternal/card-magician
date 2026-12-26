import EighthMainImporter from './EighthMainImporter.js';

export default class EighthGodImporter extends EighthMainImporter {
    static expectedStylesheet = 'new-god';
    static expectedVersion = '2024-05-29';

    get nyxStyle() {
        return 'standard';
    }
}
