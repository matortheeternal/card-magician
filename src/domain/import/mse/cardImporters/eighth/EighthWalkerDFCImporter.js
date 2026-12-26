import EighthSparkerImporter from './EighthSparkerImporter.js';
import { WALKER_TEMPLATE, walkerFieldLocations } from './walkerFace.js';

const FRONT_COST_KEYS = ['loyalty_cost_1', 'loyalty_cost_2', 'loyalty_cost_3'];
const frontFieldLocations = walkerFieldLocations('front', FRONT_COST_KEYS, 'rule_text');

export default class EighthWalkerDFCImporter extends EighthSparkerImporter {
    static expectedStylesheet = 'new-planeswalker-doublefaced';
    static expectedVersion = '2024-05-29';

    get template() {
        return WALKER_TEMPLATE;
    }

    get fieldLocations() {
        return { ...super.fieldLocations, ...frontFieldLocations };
    }

    get faceOptions() {
        return this.walkerFaceOptions;
    }
}
