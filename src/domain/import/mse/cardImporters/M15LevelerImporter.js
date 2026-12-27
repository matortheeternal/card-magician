import M15AlteredImporter from './M15AlteredImporter.js';
import readLevelSections from './levels/readLevelSections.js';
import levelerRulesText from './levels/levelerRulesText.js';
import alteredLevelLayout from './levels/alteredLevelLayout.js';

function hasLevelData(mseCard) {
    return Boolean(mseCard.level_1?.trim() && mseCard.level_2_text?.trim());
}

export default class M15LevelerImporter extends M15AlteredImporter {
    static matchesLayout(mseCard, mseSet) {
        const frames = this.chosenStyling(mseCard, mseSet, 'frames');
        return frames.includes('leveler') || hasLevelData(mseCard);
    }

    static match(mseCard, mseSet) {
        if (!this.matchesLayout(mseCard, mseSet)) return false;
        return super.match(mseCard, mseSet);
    }

    get levelSections() {
        return readLevelSections(this.mseCard, alteredLevelLayout);
    }

    importSpecialText(cmCardFace) {
        cmCardFace.rulesText = levelerRulesText(this.levelSections);
    }
}
