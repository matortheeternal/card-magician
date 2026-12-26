import EighthDFCImporter from './EighthDFCImporter.js';
import {
    WALKER_TEMPLATE, walkerFieldLocations, walkerOptions, walkerPropImporters
} from './walkerFace.js';

const BACK_COST_KEYS = ['loyalty_cost_4', 'loyalty_cost_5', 'loyalty_cost_6'];
const backFieldLocations = walkerFieldLocations('back', BACK_COST_KEYS, 'rule_text_2');

export default class EighthSparkerImporter extends EighthDFCImporter {
    static expectedStylesheet = 'new-doublefaced-sparker';
    static expectedVersion = '2024-05-29';

    get fieldLocations() {
        return { ...super.fieldLocations, ...backFieldLocations };
    }

    get backTemplate() {
        return WALKER_TEMPLATE;
    }

    get walkerFaceOptions() {
        const { commonSymbolStyle, hybridBlendStyle } = this;
        return { commonSymbolStyle, hybridBlendStyle, ...walkerOptions() };
    }

    get backOptions() {
        return this.walkerFaceOptions;
    }

    getPropImporter(key) {
        return walkerPropImporters[key] ?? super.getPropImporter(key);
    }
}
