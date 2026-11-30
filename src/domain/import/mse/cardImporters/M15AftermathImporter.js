import M15HalvesImporter from './M15HalvesImporter.js';

export default class M15AftermathImporter extends M15HalvesImporter {
    static expectedStylesheet = 'm15-aftermath';
    static expectedVersion = '2024-05-27';

    get template() {
        return 'magic/M15/Aftermath';
    }

    get firstHalf() {
        return 'top';
    }

    get secondHalf() {
        return 'bottom';
    }
}
