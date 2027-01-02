import { DEFAULT_KEYWORDS, RulesDefinitions } from 'oracle-of-pie';
import { ABILITY_WORDS } from './abilityWords.js';
import { CHAPTERS, MACROS } from './hljsConstants.js';
import unrecognizedRanges from './unrecognizedRanges.js';

const MANA_SYMBOL_PATTERN = /\{[^}]+\}|\[(?:0|[+−-](?:\d+|[Xx]))\]/;
const LEVEL_HEADER_PATTERN = /^LEVEL (?:\d+\+|\d+-\d+)\n[^\/\n]+\/[^\/\n]+\n/;
const NEXT_LEVEL_PATTERN = /(?=^LEVEL)/;
const CLASS_LEVEL_HEADER_PATTERN = /^(?:[^\n:]+:\s*Level\s+\d+|:\s*[^\n]+)\n/i;
const STATION_HEADER_PATTERN = /^\d+\+ \| /;
const D20_HEADER_PATTERN = /^\d+(?:[-\u2013\u2014]\d+)?\s*\|\s*/;
const ABILITY_WORD_PREFIX = '(?:[-*\u2022] |\\d+(?:[-\\u2013\\u2014]\\d+|\\+)? \\| )?';
const EMPHASIS_PATTERN = /_[^_\n]+_/;
const STRONG_PATTERN = /\*(?!\s)(?!\/\*)(?:[^*\n]+?)(?<!\s)\*/;

const REGEX_SPECIAL = /[.*+?^${}()|[\]\\]/g;
const WORD_CHARACTER = '[\\p{L}\\p{N}_]';

const stockDefinitions = RulesDefinitions.withDefaults();
const stockNames = [
    ...DEFAULT_KEYWORDS,
    ...stockDefinitions.keywords.definitions.map(({ name }) => name),
    ...stockDefinitions.actions.definitions.map(({ name }) => name)
];
const keywordFamilies = stockDefinitions.keywords.definitions
    .filter(definition => definition.pattern)
    .map(definition => definition.patternSource);

function escapeNames(names) {
    return [...new Set(names.map(name => name.toLowerCase()))]
        .sort((a, b) => b.length - a.length)
        .map(name => name.replace(REGEX_SPECIAL, '\\$&'));
}

function keywordPattern(customNames) {
    const terms = [...escapeNames([...stockNames, ...customNames]), ...keywordFamilies]
        .join('|');
    return new RegExp(`(?<!${WORD_CHARACTER})(?i:${terms})(?!${WORD_CHARACTER})`, 'u');
}

function abilityWordPattern(customAbilityWords) {
    const terms = escapeNames([...ABILITY_WORDS, ...customAbilityWords]).join('|');
    return new RegExp(
        `(?<=^${ABILITY_WORD_PREFIX})(?i:${terms})(?= [—-] )`, 'u'
    );
}

export default function mtg(customNames = [], customAbilityWords = []) {
    const macroRule = {
        className: 'built_in',
        begin: new RegExp(`(?<!\\w)(${MACROS})(?!\\w)`)
    };

    const symbolRule = {
        className: 'symbol',
        begin: MANA_SYMBOL_PATTERN
    };

    const abilityWordRule = {
        className: 'ability-word',
        begin: abilityWordPattern(customAbilityWords)
    };

    const emphasisRule = {
        className: 'emphasis',
        begin: EMPHASIS_PATTERN,
        contains: [symbolRule, macroRule]
    };

    const strongRule = {
        className: 'strong',
        begin: STRONG_PATTERN,
        contains: [symbolRule, macroRule]
    };

    const keywordRule = {
        className: 'keyword',
        begin: keywordPattern(customNames)
    };

    const commentRule = {
        className: 'comment',
        begin: /\(/,
        end: /\)/,
        contains: [symbolRule]
    };

    function blockRule(begin, end) {
        return {
            className: 'block',
            begin,
            end: end || new RegExp(`(?=${begin.source})`),
            endsParent: false,
            contains: [
                commentRule,
                symbolRule,
                abilityWordRule,
                emphasisRule,
                strongRule,
                keywordRule,
                macroRule,
            ]
        };
    }

    const levelBlockRule = blockRule(
        LEVEL_HEADER_PATTERN,
        NEXT_LEVEL_PATTERN
    );
    const classBlockRule = blockRule(CLASS_LEVEL_HEADER_PATTERN);
    const stationBlockRule = blockRule(STATION_HEADER_PATTERN);
    const d20BlockRule = blockRule(D20_HEADER_PATTERN);
    const sagaBlockRule = blockRule(
        new RegExp(`^(${CHAPTERS})(?:, (${CHAPTERS}))* [—-] `)
    );

    return {
        name: 'MTG',
        case_insensitive: false,
        unicodeRegex: true,
        contains: [
            commentRule,
            levelBlockRule,
            classBlockRule,
            stationBlockRule,
            d20BlockRule,
            sagaBlockRule,
            symbolRule,
            abilityWordRule,
            emphasisRule,
            strongRule,
            keywordRule,
            macroRule,
        ]
    };
}

function markTextNode(node, start, end) {
    const span = document.createElement('span');
    span.className = 'hljs-unrecognized';
    const range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, end);
    range.surroundContents(span);
}

function markNodeRanges({ node, start, end }, ranges) {
    for (const range of ranges) {
        if (range.start >= end) continue;
        if (range.end <= start) break;
        markTextNode(node, Math.max(range.start - start, 0),
                     Math.min(range.end, end) - start);
    }
}

export function markUnrecognizedText(editor, parsed) {
    const ranges = unrecognizedRanges(parsed).reverse();
    if (!ranges.length) return;
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    let offset = 0;
    const textNodes = [];
    while (walker.nextNode()) {
        const node = walker.currentNode;
        const end = offset + node.length;
        if (!node.parentElement.closest('.hljs-comment'))
            textNodes.push({ node, start: offset, end });
        offset = end;
    }
    for (const node of textNodes) markNodeRanges(node, ranges);
}
