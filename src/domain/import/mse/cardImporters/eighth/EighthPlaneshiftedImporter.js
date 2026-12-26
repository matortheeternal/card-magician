import EighthMainImporter from './EighthMainImporter.js';

export default class EighthPlaneshiftedImporter extends EighthMainImporter {
    static expectedStylesheet = 'planeshifted';
    static expectedVersion = '2024-05-29';

    get frame() {
        return 'planeshifted';
    }
}
