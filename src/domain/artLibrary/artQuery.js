const TOKEN_PATTERN = /(-?)(?:([a-z]+):)?(?:"([^"]*)"|(\S+))/gi;

const FLAGS = {
    untagged: asset => asset.isUntagged,
    uncredited: asset => asset.isUncredited
};

function includesText(value, text) {
    return value.toLowerCase().includes(text);
}

function matchesWord(asset, text) {
    const fields = [asset.location, asset.title, asset.artist, asset.platform];
    return fields.some(field => includesText(field, text))
        || asset.tags.some(tag => includesText(tag, text));
}

const KEYED_TERMS = {
    t: text => asset => asset.tags.some(tag => tag.toLowerCase() === text),
    a: text => asset => includesText(asset.artist, text),
    p: text => asset => includesText(asset.platform, text),
    in: text => asset => asset.location.toLowerCase().startsWith(text),
    is: text => FLAGS[text] ?? (() => false)
};

function wordTerm(key, text) {
    const word = key ? `${key}:${text}` : text;
    return asset => matchesWord(asset, word);
}

function createTerm([, negation, key, quoted, bare]) {
    const text = (quoted ?? bare).toLowerCase();
    const createKeyed = KEYED_TERMS[key?.toLowerCase()];
    const term = createKeyed ? createKeyed(text) : wordTerm(key?.toLowerCase(), text);
    return negation ? asset => !term(asset) : term;
}

export function parseArtQuery(text) {
    const terms = [...text.matchAll(TOKEN_PATTERN)].map(createTerm);
    return {
        isEmpty: terms.length === 0,
        matches: asset => terms.every(term => term(asset))
    };
}

export function quoteQueryValue(value) {
    return value.includes(' ') ? `"${value}"` : value;
}
