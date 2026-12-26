import EighthImporter from './EighthImporter.js';
import {
    WALKER_TEMPLATE, walkerFieldLocations, walkerOptions, walkerPropImporters
} from './walkerFace.js';

export default class EighthWalkerImporter extends EighthImporter {
    static expectedStylesheet = 'new-planeswalker';
    static expectedVersion = '2024-05-29';

    get template() {
        return WALKER_TEMPLATE;
    }

    get frame() {
        return 'standard';
    }

    get isTall() {
        return false;
    }

    get fieldLocations() {
        return walkerFieldLocations('front', [], 'rule_text');
    }

    get faceOptions() {
        const { frame, isTall } = this;
        return { ...super.faceOptions, ...walkerOptions({ frame, tall: isTall }) };
    }

    getPropImporter(key) {
        return walkerPropImporters[key] ?? super.getPropImporter(key);
    }
}
