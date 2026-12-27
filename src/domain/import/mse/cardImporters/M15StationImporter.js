import M15LevelerImporter from './M15LevelerImporter.js';
import stationRulesText from './levels/stationRulesText.js';
import { convertRulesText } from '../cardPropertyImporters.js';

const SPACECRAFT_SUBTYPE_PATTERN = /\b(?:spacecraft|planet)\b/i;

function isAutoSpacecraft(mseCard, options) {
    if (!options.includes('auto spacecraft')) return false;
    return SPACECRAFT_SUBTYPE_PATTERN.test(convertRulesText(mseCard.sub_type));
}

function lastLevelWithStats(levels) {
    return levels.findLast(({ power, toughness }) => power || toughness);
}

export default class M15StationImporter extends M15LevelerImporter {
    static matchesLayout(mseCard, mseSet) {
        const options = this.chosenStyling(mseCard, mseSet, 'other_options');
        if (isAutoSpacecraft(mseCard, options)) return true;
        const frames = this.chosenStyling(mseCard, mseSet, 'frames');
        const containers = this.stylingDataFor(mseCard, mseSet)?.level_containers;
        return frames.includes('leveler') && containers === 'station';
    }

    importStationStats(cmCardFace, levels) {
        if (cmCardFace.power || cmCardFace.toughness) return;
        const level = lastLevelWithStats(levels);
        if (!level) return;
        cmCardFace.power = level.power;
        cmCardFace.toughness = level.toughness;
    }

    importSpecialText(cmCardFace) {
        const sections = this.levelSections;
        cmCardFace.rulesText = stationRulesText(sections);
        this.importStationStats(cmCardFace, sections.levels);
    }
}
