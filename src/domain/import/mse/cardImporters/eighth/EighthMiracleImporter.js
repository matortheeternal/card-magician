import EighthMainImporter from './EighthMainImporter.js';

export default class EighthMiracleImporter extends EighthMainImporter {
    static expectedStylesheet = 'new-miracle';
    static expectedVersion = '2024-05-29';

    get miracleStyle() {
        return 'standard';
    }
}
