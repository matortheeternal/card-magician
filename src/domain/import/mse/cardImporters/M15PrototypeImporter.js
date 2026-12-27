import M15AlteredImporter from './M15AlteredImporter.js';
import { convertRulesText } from '../cardPropertyImporters.js';

const REMINDER_START_PATTERN = /^([^(]*?)\s*(\(.*)$/s;

export default class M15PrototypeImporter extends M15AlteredImporter {
    static match(mseCard, mseSet) {
        const frames = this.chosenStyling(mseCard, mseSet, 'frames');
        if (!frames.includes('prototype')) return false;
        return super.match(mseCard, mseSet);
    }

    get prototypeStats() {
        const cost = convertRulesText(`<sym>${this.mseCard.casting_cost_2 ?? ''}</sym>`);
        const power = this.mseCard.power_2 ?? '';
        const toughness = this.mseCard.toughness_2 ?? '';
        return `${cost} — ${power}/${toughness}`;
    }

    get prototypeText() {
        const keywordText = convertRulesText(this.mseCard.level_1_text).trim();
        const match = keywordText.match(REMINDER_START_PATTERN);
        if (!match) return `${keywordText} ${this.prototypeStats}`;
        return `${match[1]} ${this.prototypeStats} ${match[2]}`;
    }

    importSpecialText(cmCardFace) {
        cmCardFace.rulesText = [this.prototypeText, cmCardFace.rulesText]
            .filter(Boolean).join('\n');
    }
}
