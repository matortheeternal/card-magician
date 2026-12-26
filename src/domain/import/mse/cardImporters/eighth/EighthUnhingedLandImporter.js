import EighthZendikarLandImporter from './EighthZendikarLandImporter.js';

export default class EighthUnhingedLandImporter extends EighthZendikarLandImporter {
    static expectedStylesheet = 'new-unland';
    static expectedVersion = '2024-05-29';

    get frame() {
        return 'unhinged';
    }
}
