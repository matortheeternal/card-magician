import ImageFieldValue from '../../card/ImageFieldValue.js';
import faceSymbolMap from './faceSymbolMap.js';
import { convertCardStamp } from './mseStamps.js';
import { convertWatermark } from './mseWatermarks.js';

const L = localize('import-mse');

const XML_TAG_PATTERN = /<[^>]*>/g;
const DESIGNER_BRUSHES = ['mechanics', 'wide mechanics'];
const SYMBOL_TAG_PATTERN = /<sym(?:-auto)?>([^<]+)<\/sym(?:-auto)?>/g;
const ITALIC_TAG_PATTERN = new RegExp(
    '<i(?:-(?:auto|flavor))?>([\\s\\S]*?)</i(?:-(?:auto|flavor))?>', 'g'
);
const BOLD_TAG_PATTERN = /<b>([\s\S]*?)<\/b>/g;
const OUTER_SPACE_PATTERN = /^(\s*)([\s\S]*?)(\s*)$/;
const FOLLOWING_DASH_PATTERN = /^\s*[—-]\s/;
const ANGLED_APOSTROPHE_PATTERN = /[\u2018\u2019]/g;

/**
 * Removes XML tags from the input string, preserving the text in the tags.
 *
 * @param {string} str
 * @returns {string}
 */
function stripTags(str) {
    if (!str) return '';
    return str.replaceAll(XML_TAG_PATTERN, '');
}

function convertSymbols(str) {
    if (!str) return '';
    const expr = SYMBOL_TAG_PATTERN;
    return str.replaceAll(expr, (match, g1) => {
        return activeGame.ManaScribe.ActivationCost.parse(g1).toString(true);
    }).replaceAll('–', '-');
}

function isParenthesized(text, core, offset, fullMatch) {
    if (core.startsWith('(') && core.endsWith(')')) return true;
    const before = text.slice(0, offset);
    const after = text.slice(offset + fullMatch.length);
    return before.endsWith('(') && after.startsWith(')');
}

function isAutoAbilityWord(core, text, offset, fullMatch) {
    const after = stripTags(text.slice(offset + fullMatch.length));
    if (!FOLLOWING_DASH_PATTERN.test(after)) return false;
    return Boolean(window.activeGame?.oracleAssistance?.isAbilityWord?.(core));
}

function wrapFormattedSpan(inner, marker, skip = () => false) {
    const plain = stripTags(inner);
    const [, leading, core, trailing] = plain.match(OUTER_SPACE_PATTERN);
    if (!core || skip(core)) return plain;
    return `${leading}${marker}${core}${marker}${trailing}`;
}

function convertFormattingTags(str) {
    if (!str) return '';
    return str
        .replaceAll(ITALIC_TAG_PATTERN, (match, inner, offset, source) =>
            wrapFormattedSpan(inner, '_', core =>
                isParenthesized(source, core, offset, match)
                || isAutoAbilityWord(core, source, offset, match)))
        .replaceAll(BOLD_TAG_PATTERN, (match, inner) =>
            wrapFormattedSpan(inner, '*'));
}

export function convertRulesText(value) {
    return stripTags(convertFormattingTags(convertSymbols(value)));
}

const colorSymbols = {
    white: 'w',
    blue: 'u',
    black: 'b',
    red: 'r',
    green: 'g',
    colorless: 'c',
    artifact: 'a',
    land: 'l',
    hybrid: 'h',
    multicolor: 'm'
};

const rarity = {
    'basic land': 'land',
    common: 'common',
    uncommon: 'uncommon',
    rare: 'rare',
    'mythic rare': 'mythic',
    special: 'special',
    masterpiece: 'special',
};

const levelKeys = [
    'level_1_text',
    'level_2_text',
    'level_3_text',
    'level_4_text',
    'level_5_text',
    'level_6_text',
];

export function combineLevelText(mseCard) {
    const text = [];
    for (const key of levelKeys) {
        if (!Object.hasOwn(mseCard, key)) break;
        const value = convertRulesText(mseCard[key]);
        text.push(value);
    }
    return text;
}

function importCredit(slot) {
    return (value, cmCardFace, adapter, faceFields) => {
        const brush = faceFields[`additional_credit_brush${slot}`];
        if (!DESIGNER_BRUSHES.includes(brush)) return;
        cmCardFace.designer ||= value;
    };
}

export const tokenPropImporters = {
    casting_cost: (value, cmCardFace) => {
        const cost = activeGame.ManaScribe.ManaCost.parse(value);
        cmCardFace.colorOverride = cost.colors.map(c => c.toLowerCase());
    },
};

function parseRgbStringToHex(rgbString) {
    const match = rgbString.match(/\d+/g);
    if (!match || match.length < 3) {
        console.warn(`Invalid RGB color format "${rgbString}"`);
        return null;
    }
    return '#' + match.slice(0, 3)
        .map(x => parseInt(x).toString(16).padStart(2, '0'))
        .join('');
}

function normalizeCardName(name) {
    return name.replaceAll(ANGLED_APOSTROPHE_PATTERN, '\'');
}

export default {
    notes: (value, cmCard) => cmCard.notes = stripTags(value),
    card_color: (value, cmCardFace) => {
        cmCardFace.colorOverride = value.split(', ')
            .map(key => colorSymbols[key])
            .filter(Boolean);
    },
    name: (value, cmCardFace) => cmCardFace.name = normalizeCardName(value),
    alias: (value, cmCardFace) => cmCardFace.alias = value,
    casting_cost: (value, cmCardFace) => {
        cmCardFace.manaCost = activeGame.ManaScribe.ManaCost.parse(value);
    },
    image: async (value, cmCardFace, adapter) => {
        const blob = await adapter.getImage(value);
        if (!blob) return;
        cmCardFace.artImage = await ImageFieldValue.fromFile(blob);
    },
    super_type: (value, cmCardFace) => {
        cmCardFace.superType = stripTags(value).trimEnd();
    },
    sub_type: (value, cmCardFace) => {
        cmCardFace.subType = stripTags(value).trimEnd();
    },
    rarity: (value, cmCardFace) => cmCardFace.rarity = rarity[value] || 'common',
    rule_text: (value, cmCardFace) => {
        cmCardFace.rulesText = convertRulesText(value);
    },
    chapter_text: (value, cmCardFace) => {
        cmCardFace.preText = convertRulesText(value).trim();
    },
    flavor_text: (value, cmCardFace) => {
        cmCardFace.flavorText = stripTags(convertSymbols(value));
    },
    power: (value, cmCardFace) => cmCardFace.power = value,
    toughness: (value, cmCardFace) => cmCardFace.toughness = value,
    transformation: (value, cmCardFace) => {
        const lastOption = value.split(', ').pop();
        cmCardFace.faceSymbol = faceSymbolMap[lastOption] || 'autodetect';
    },
    illustrator: (value, cmCardFace) => cmCardFace.illustrator = value,
    additional_credit: importCredit(''),
    additional_credit_2: importCredit('_2'),
    additional_credit_3: importCredit('_3'),
    vorthos_box: (value, cmCardFace) => cmCardFace.footnote = stripTags(value),
    card_stamp: (value, cmCardFace) => {
        cmCardFace.cardStamp = convertCardStamp(value);
    },
    watermark: (value, cmCardFace) => {
        const watermark = convertWatermark(value);
        if (watermark === undefined)
            return log('import').warn(L`Skipped unsupported MSE watermark "${value}"`);
        cmCardFace.watermark = watermark;
    },
    border_color: (value, cmCardFace) => {
        const color = parseRgbStringToHex(value);
        if (!color) return;
        cmCardFace.borderColor = activeGame.borderColors.presetIdFor(color);
    },
};
