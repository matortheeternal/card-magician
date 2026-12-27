import EighthMainImporter from './EighthMainImporter.js';
import { LEVELER_TEXT_KEYS, eighthLevelerRulesText } from './levelerRulesText.js';

function importLevelerText(value, cmCardFace, adapter, fields) {
    cmCardFace.rulesText = eighthLevelerRulesText(fields);
}

export default class EighthLevelerImporter extends EighthMainImporter {
    static expectedStylesheet = 'new-leveler';
    static expectedVersion = '2024-05-29';

    getPropImporter(key) {
        if (LEVELER_TEXT_KEYS.includes(key)) return importLevelerText;
        return super.getPropImporter(key);
    }
}
