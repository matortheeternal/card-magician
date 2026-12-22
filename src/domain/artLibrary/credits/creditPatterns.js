import { displayName, displayText } from './creditText.js';

const TOKEN_SPLIT = /(\{(?:title|artist|platform|\*)\})/;
const REGEX_SPECIAL = /[.*+?^${}()|[\]\\]/g;
const ANY_TEXT = '.*?';
const CLEANERS = { title: displayText, artist: displayName, platform: displayText };

export const CREDIT_PATTERN_TOKENS = ['title', 'artist', 'platform', '*'];

function escapeLiteral(text) {
    return text.replace(REGEX_SPECIAL, '\\$&');
}

function tokenSource(token, used) {
    const name = token.slice(1, -1);
    if (name === '*' || used.has(name)) return ANY_TEXT;
    used.add(name);
    return `(?<${name}>.+?)`;
}

export function compileCreditPattern(pattern) {
    const used = new Set();
    const source = pattern.split(TOKEN_SPLIT).map((part, index) => {
        return index % 2 ? tokenSource(part, used) : escapeLiteral(part);
    }).join('');
    return used.size ? new RegExp(`^${source}$`, 'iu') : null;
}

function cleanGroups(groups) {
    const entries = Object.entries(groups).map(([field, value]) => {
        return [field, CLEANERS[field](value)];
    });
    return Object.fromEntries(entries);
}

export function createPatternRule(pattern) {
    const expression = compileCreditPattern(pattern);
    return {
        id: `pattern:${pattern}`,
        name: pattern,
        pattern,
        isPattern: true,
        match: stem => {
            const groups = expression?.exec(stem)?.groups;
            return groups ? cleanGroups(groups) : null;
        }
    };
}
