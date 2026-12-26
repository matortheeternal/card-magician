import EighthTokenImporter from './EighthTokenImporter.js';

export default class EighthNyxTokenImporter extends EighthTokenImporter {
    static expectedStylesheet = 'new-token-nyx';
    static expectedVersion = '2024-05-29';

    get nyxStyle() {
        return 'standard';
    }
}
