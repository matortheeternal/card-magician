import {
    ALL_BASE_TYPES,
    CANONICAL_SUPER_ORDER,
    requiredParentTypes
} from './typeCatalog.js';

const WHITESPACE = /\s+/;
const DASH_SEPARATOR = /\s+(?:--|-)\s+/g;
const TRAILING_DASH = /\s+(?:--|-)\s*$/;
const TYPE_LINE_SPLIT = /\s*[—]\s*|\s+(?:--|-)\s+/;

const CANONICAL_INDEX = new Map(
    CANONICAL_SUPER_ORDER.map((word, index) => [word.toLowerCase(), { word, index }])
);

export function wordsOf(text) {
    return String(text ?? '').trim().split(WHITESPACE).filter(Boolean);
}

export function hasToken(text, token) {
    const target = token.toLowerCase();
    return wordsOf(text).some(word => word.toLowerCase() === target);
}

export function formatTypeLine(superType, subType) {
    const left = String(superType ?? '').trim();
    const right = String(subType ?? '').trim();
    if (!left && !right) return '';
    if (!right) return left;
    return `${left} — ${right}`;
}

export function normalizeTypeLineInput(raw) {
    return String(raw ?? '')
        .replace(DASH_SEPARATOR, ' — ')
        .replace(TRAILING_DASH, ' — ');
}

export function parseTypeLine(raw) {
    const text = String(raw ?? '');
    const parts = text.split(TYPE_LINE_SPLIT);
    const superType = wordsOf(parts[0]).join(' ');
    const subType = parts.length > 1 ? wordsOf(parts.slice(1).join(' ')).join(' ') : '';
    return { superType, subType, hasSeparator: parts.length > 1 };
}

function endsWithDelimiter(text) {
    return !text || WHITESPACE.test(text.slice(-1)) || text.endsWith('—');
}

export function extractFilterQuery(raw) {
    const text = String(raw ?? '');
    if (endsWithDelimiter(text)) return '';
    const lastSegment = text.split(TYPE_LINE_SPLIT).pop() ?? '';
    const token = wordsOf(lastSegment).pop() ?? '';
    if (!token || CANONICAL_INDEX.has(token.toLowerCase())) return '';
    return token;
}

export function orderSuperTypeTokens(words) {
    const known = [];
    const custom = [];
    const seen = new Set();
    for (const word of words) {
        const key = word.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        const entry = CANONICAL_INDEX.get(key);
        if (entry) {
            known.push(entry);
            continue;
        }
        custom.push(word);
    }
    known.sort((a, b) => a.index - b.index);
    return [...known.map(entry => entry.word), ...custom].join(' ');
}

export function activeBaseTypes(superType) {
    const present = new Set(wordsOf(superType).map(word => word.toLowerCase()));
    return ALL_BASE_TYPES.filter(type => present.has(type.toLowerCase()));
}

export function toggleSuperTypeToken(superType, token) {
    const words = wordsOf(superType);
    const target = token.toLowerCase();
    const exists = words.some(word => word.toLowerCase() === target);
    const next = exists
        ? words.filter(word => word.toLowerCase() !== target)
        : [...words, token];
    return orderSuperTypeTokens(next);
}

export function toggleSubTypeToken(superType, subType, token, projectParentMap) {
    const words = wordsOf(subType);
    const target = token.toLowerCase();
    const exists = words.some(word => word.toLowerCase() === target);
    if (exists) {
        const remaining = words.filter(word => word.toLowerCase() !== target);
        return { superType, subType: remaining.join(' ') };
    }
    const superTokens = new Set(wordsOf(superType).map(word => word.toLowerCase()));
    const needed = requiredParentTypes(token, superTokens, projectParentMap);
    const nextSuper = needed.length
        ? orderSuperTypeTokens([...wordsOf(superType), ...needed])
        : superType;
    return {
        superType: nextSuper,
        subType: [...words, token].join(' ')
    };
}

export function stripTrailingPartialToken(superType, subType, query) {
    if (!query) return { superType, subType };
    const target = query.toLowerCase();
    const subWords = wordsOf(subType);
    if (subWords.length && subWords[subWords.length - 1].toLowerCase() === target)
        return { superType, subType: subWords.slice(0, -1).join(' ') };
    const superWords = wordsOf(superType);
    if (superWords.length && superWords[superWords.length - 1].toLowerCase() === target)
        return { superType: superWords.slice(0, -1).join(' '), subType };
    return { superType, subType };
}

export function applyTypeChoice(
    superType, subType, choice, { query = '', projectParentMap } = {}
) {
    const cleaned = stripTrailingPartialToken(superType, subType, query);
    if (choice.kind === 'combo') {
        return {
            superType: orderSuperTypeTokens(wordsOf(choice.superType)),
            subType: wordsOf(choice.subType).join(' ')
        };
    }
    if (choice.kind === 'super') {
        return {
            superType: toggleSuperTypeToken(cleaned.superType, choice.value),
            subType: cleaned.subType
        };
    }
    return toggleSubTypeToken(
        cleaned.superType, cleaned.subType, choice.value, projectParentMap
    );
}
