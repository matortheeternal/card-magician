import EighthSplitImporter from './EighthSplitImporter.js';
import { convertRulesText } from '../../cardPropertyImporters.js';

export default class EighthFuseImporter extends EighthSplitImporter {
    static expectedStylesheet = 'new-split-fuse';
    static expectedVersion = '2024-05-29';

    get centerTextKeys() {
        return ['center_text', 'center_text'];
    }

    importSplitText(face) {
        const text = this.mseCard.rule_text_3;
        if (text) face.fuseText = convertRulesText(text);
    }
}
