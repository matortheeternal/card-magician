import M15AlteredImporter from './M15AlteredImporter.js';
import { convertRulesText } from '../cardPropertyImporters.js';

const CLASS_SUBTYPE_PATTERN = /\bclass\b/i;
const ZERO_WIDTH_SPACE_PATTERN = /\u200b/g;
const TRAILING_COLON_PATTERN = /:\s*$/;
const CLASS_LEVEL_NUMBERS = [2, 3, 4];

function cleanText(value) {
    return convertRulesText(value).replaceAll(ZERO_WIDTH_SPACE_PATTERN, '').trim();
}

function getStylingData(mseCard, mseSet) {
    const stylesheet = mseCard.stylesheet || mseSet.stylesheet;
    return mseCard.has_styling === 'false'
        ? mseSet.styling?.[`magic-${stylesheet}`]
        : mseCard.styling_data;
}

function isClassCard(mseCard, mseSet) {
    const options = getStylingData(mseCard, mseSet)?.other_options ?? '';
    if (options.split(', ').includes('class')) return true;
    return CLASS_SUBTYPE_PATTERN.test(mseCard.sub_type ?? '');
}

export default class M15ClassImporter extends M15AlteredImporter {
    static expectedVersion = '2026-09-06';
    static expectedStylesheet = 'm15-saga';

    static match(mseCard, mseSet) {
        if (!isClassCard(mseCard, mseSet)) return false;
        return super.match(mseCard, mseSet);
    }

    get template() {
        return 'magic/M15/Class';
    }

    buildClassRulesText() {
        const sections = [];
        const level1 = cleanText(this.mseCard.level_1_text);
        if (level1) sections.push(level1);

        for (const levelNumber of CLASS_LEVEL_NUMBERS) {
            const text = cleanText(this.mseCard[`level_${levelNumber}_text`]);
            if (!text) continue;
            const rawCost = cleanText(this.mseCard[`level_${levelNumber + 7}_text`]);
            const cost = rawCost.replace(TRAILING_COLON_PATTERN, '');
            const rawLabel = cleanText(this.mseCard[`level_${levelNumber}`]);
            const label = rawLabel || `Level ${levelNumber}`;
            sections.push(`${cost}: ${label}\n${text}`);
        }

        return sections.join('\n\n');
    }

    async importProps(fields, cmCardFace) {
        await super.importProps(fields, cmCardFace);
        cmCardFace.rulesText = this.buildClassRulesText();
    }
}
