const TOKEN_PATTERN = /(-?)(?:([a-z]+):)?(?:"([^"]*)"|(\S+))/gi;

export const ALL_FOLDERS_TERM = 'in:*';
export const INBOX_TERM = 'is:inbox';

const FLAGS = {
    untagged: () => asset => asset.isUntagged,
    uncredited: () => asset => asset.isUncredited,
    used: ({ usage }) => asset => usage.has(asset.hash),
    unused: ({ usage }) => asset => !usage.has(asset.hash),
    inbox: () => asset => Boolean(asset.root?.isInbox)
};

function includesText(value, text) {
    return value.toLowerCase().includes(text);
}

function matchesWord(asset, text) {
    const fields = [asset.location, asset.title, asset.artist, asset.platform];
    return fields.some(field => includesText(field, text))
        || asset.tags.some(tag => includesText(tag, text));
}

function inFolder(text) {
    if (text === '*') return () => true;
    return asset => asset.location.toLowerCase().startsWith(text);
}

const KEYED_TERMS = {
    t: text => asset => asset.tags.some(tag => tag.toLowerCase() === text),
    a: text => asset => includesText(asset.artist, text),
    p: text => asset => includesText(asset.platform, text),
    in: inFolder,
    is: (text, context) => FLAGS[text]?.(context) ?? (() => false)
};

function wordTerm(key, text) {
    const word = key ? `${key}:${text}` : text;
    return asset => matchesWord(asset, word);
}

function createTerm([, negation, key, quoted, bare], context) {
    const text = (quoted ?? bare).toLowerCase();
    const createKeyed = KEYED_TERMS[key?.toLowerCase()];
    const term = createKeyed
        ? createKeyed(text, context)
        : wordTerm(key?.toLowerCase(), text);
    return negation ? asset => !term(asset) : term;
}

function isPositive([, negation, key], expectedKey) {
    return !negation && key?.toLowerCase() === expectedKey;
}

function selectsInbox(token) {
    const [, , , quoted, bare] = token;
    return isPositive(token, 'is') && (quoted ?? bare).toLowerCase() === 'inbox';
}

function choosesFolder(token) {
    return isPositive(token, 'in') || selectsInbox(token);
}

export function parseArtQuery(text, context = { usage: new Map() }) {
    const tokens = [...text.matchAll(TOKEN_PATTERN)];
    const terms = tokens.map(token => createTerm(token, context));
    return {
        isEmpty: terms.length === 0,
        choosesFolder: tokens.some(choosesFolder),
        selectsInbox: tokens.some(selectsInbox),
        matches: asset => terms.every(term => term(asset))
    };
}

export function toggleQueryTerm(query, term) {
    const tokens = [...query.matchAll(TOKEN_PATTERN)].map(([token]) => token);
    const remaining = tokens.filter(token => token.toLowerCase() !== term.toLowerCase());
    if (remaining.length === tokens.length) remaining.push(term);
    return remaining.join(' ');
}

export function quoteQueryValue(value) {
    return value.includes(' ') ? `"${value}"` : value;
}
