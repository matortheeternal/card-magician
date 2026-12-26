import EighthMainImporter from './EighthMainImporter.js';

export default class EighthClearImporter extends EighthMainImporter {
    static expectedStylesheet = 'new-clear';
    static expectedVersion = '2024-05-29';

    get frame() {
        return 'clear';
    }
}
