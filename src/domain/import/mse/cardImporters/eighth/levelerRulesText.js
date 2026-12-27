import readLevelSections from '../levels/readLevelSections.js';
import levelerRulesText from '../levels/levelerRulesText.js';
import levelKeys from '../levels/levelKeys.js';

const EIGHTH_LEVEL_LAYOUT = {
    intro: 'rule_text',
    levels: [
        levelKeys('level_1', 'rule_text_2', '_2'),
        levelKeys('level_2', 'rule_text_3', '_3')
    ]
};

export const LEVELER_TEXT_KEYS = [
    EIGHTH_LEVEL_LAYOUT.intro,
    ...EIGHTH_LEVEL_LAYOUT.levels.flatMap(({ range, text }) => [range, text])
];

export function eighthLevelerRulesText(fields) {
    return levelerRulesText(readLevelSections(fields, EIGHTH_LEVEL_LAYOUT));
}
