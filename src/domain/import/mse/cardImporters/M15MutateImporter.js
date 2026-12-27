import M15AlteredImporter from './M15AlteredImporter.js';
import { convertRulesText } from '../cardPropertyImporters.js';

export default class M15MutateImporter extends M15AlteredImporter {
    static match(mseCard, mseSet) {
        const frames = this.chosenStyling(mseCard, mseSet, 'frames');
        if (!frames.includes('mutate')) return false;
        return super.match(mseCard, mseSet);
    }

    importSpecialText(cmCardFace) {
        const mutateText = convertRulesText(this.mseCard.level_1_text).trim();
        cmCardFace.rulesText = [mutateText, cmCardFace.rulesText]
            .filter(Boolean).join('\n');
    }
}
