import EighthTokenImporter from './EighthTokenImporter.js';

export default class EighthClearTokenImporter extends EighthTokenImporter {
    static expectedStylesheet = 'new-token-clear';
    static expectedVersion = '2024-05-29';

    get frame() {
        return 'clear';
    }
}
