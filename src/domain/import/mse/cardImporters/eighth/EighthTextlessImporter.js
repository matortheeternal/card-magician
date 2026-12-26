import EighthImporter from './EighthImporter.js';

export default class EighthTextlessImporter extends EighthImporter {
    static expectedStylesheet = 'new-textless';
    static expectedVersion = '2024-05-29';

    get template() {
        return 'magic/Eighth/Textless';
    }
}
