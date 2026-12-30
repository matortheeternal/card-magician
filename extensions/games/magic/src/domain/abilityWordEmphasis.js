import Oracle, { CANON_ABILITY_WORDS } from 'oracle-of-pie';
import { matchAbilityWordCandidate } from './cardTraits/textStructures.js';
import { CHAPTERS } from './hljsConstants.js';
import { projectDefinitions } from './projectMechanics.js';

const LINE_PREFIX_PATTERN = /^((?:[-*\u2022] |\d+(?:[-\u2013\u2014]\d+|\+)? \| ))(.*)$/;
const CHAPTER_PREFIX_PATTERN = new RegExp(`^(?:${CHAPTERS})(?:, (?:${CHAPTERS}))*$`, 'i');
const MODAL_CHOOSE_PATTERN = /^choose\s+(?:one|two|three|four|five|both|x|an?|up to)\b/i;
const CANON_ABILITY_WORD_SET = new Set(
    CANON_ABILITY_WORDS.map(word => word.toLowerCase())
);
export const UPRIGHT_SPACED_HEADERS = new Set([
    'to solve', 'solved', 'visit', 'prize', 'exhaust'
]);
const PARAMETERIZED_STOCK_KEYWORD = new RegExp(
    '^(?:craft with|equip (?!the\\b|an?\\b|your\\b|this\\b|all\\b))', 'i'
);
const NUMERIC_TAIL = /\s+(?:\d+|x)$/i;

let stockOracle;

function getStockOracle() {
    stockOracle ??= new Oracle();
    return stockOracle;
}

function enabledNames(entries = []) {
    return entries
        .filter(entry => !entry.disabled && entry.name?.trim())
        .map(entry => entry.name.trim().toLowerCase());
}

function customUprightNames(project) {
    const definitions = projectDefinitions(project);
    return [
        ...enabledNames(definitions.keywords),
        ...enabledNames(definitions.actions),
        ...enabledNames(definitions.batchTerms),
        ...enabledNames(definitions.tokens)
    ];
}

function matchesCustomMechanic(lowerLabel, names) {
    return names.some(name => lowerLabel === name || lowerLabel.startsWith(`${name} `));
}

function isOracleKeywordOrNumbered(oracle, label) {
    if (oracle.isKeyword(label)) return true;
    const base = label.replace(NUMERIC_TAIL, '');
    return base !== label && oracle.isKeyword(base);
}

export function isAbilityWordLabel(name, project) {
    const lower = name.trim().toLowerCase();
    if (!lower) return false;
    if (CANON_ABILITY_WORD_SET.has(lower)) return true;
    return enabledNames(projectDefinitions(project).abilityWords).includes(lower);
}

export function isKeywordCostLabel(name, oracle, project) {
    const lower = name.toLowerCase();
    if (UPRIGHT_SPACED_HEADERS.has(lower)) return false;
    if (isAbilityWordLabel(name, project)) return false;
    return isOracleKeywordOrNumbered(oracle, name);
}

export function isUprightLabel(name, oracle, project) {
    const lower = name.trim().toLowerCase();
    if (!lower) return false;
    if (UPRIGHT_SPACED_HEADERS.has(lower)) return true;
    if (isOracleKeywordOrNumbered(oracle, name)) return true;
    if (matchesCustomMechanic(lower, customUprightNames(project))) return true;
    return PARAMETERIZED_STOCK_KEYWORD.test(name);
}

function splitLinePrefix(line) {
    const match = line.match(LINE_PREFIX_PATTERN);
    if (!match) return { prefix: '', body: line };
    return { prefix: match[1], body: match[2] };
}

function isNonAbilityHeader(label, body, isAbilityWord, isUpright) {
    return CHAPTER_PREFIX_PATTERN.test(label)
        || MODAL_CHOOSE_PATTERN.test(label)
        || isAbilityWord(label)
        || isUpright(label, body);
}

export function findUnitalicizedAbilityWord(line, {
    isAbilityWord = () => false,
    isUprightLabel: isUpright = () => false
} = {}) {
    if (!line) return null;
    const { prefix, body } = splitLinePrefix(line);
    const match = matchAbilityWordCandidate(body);
    if (!match) return null;
    const [, label, dash, rest] = match;
    if (isNonAbilityHeader(label, body, isAbilityWord, isUpright)) return null;
    return {
        prefix,
        label,
        dash,
        rest,
        labelStart: prefix.length,
        labelEnd: prefix.length + label.length
    };
}

function wrapLine(line, predicates) {
    const match = findUnitalicizedAbilityWord(line, predicates);
    if (!match) return line;
    return `${match.prefix}_${match.label}_ ${match.dash} ${match.rest}`;
}

export function wrapAbilityWordEmphasis(text, predicates) {
    if (!text) return '';
    return text.split('\n').map(line => wrapLine(line, predicates)).join('\n');
}

export function wrapStockAbilityWordEmphasis(text) {
    const oracle = getStockOracle();
    return wrapAbilityWordEmphasis(text, {
        isAbilityWord: label => isAbilityWordLabel(label),
        isUprightLabel: label => isUprightLabel(label, oracle)
    });
}
