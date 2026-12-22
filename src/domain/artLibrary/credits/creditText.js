const CAMEL_BOUNDARY = /(\p{Ll})(\p{Lu})/gu;
const SEPARATORS = /[\s_-]+/;
const UPPERCASE = /\p{Lu}/u;
const TRAILING_DIGITS = /\d+$/;
const NON_ALPHANUMERIC = /[^\p{L}\p{N}]+/gu;

export function splitWords(text) {
    const spaced = text.normalize('NFC').replace(CAMEL_BOUNDARY, '$1 $2');
    return spaced.split(SEPARATORS).filter(Boolean);
}

function capitalize(word) {
    return word[0].toUpperCase() + word.slice(1);
}

export function displayText(text) {
    const words = splitWords(text);
    if (UPPERCASE.test(text)) return words.join(' ');
    return words.map(capitalize).join(' ');
}

export function displayName(text) {
    return displayText(text.trim().replace(TRAILING_DIGITS, ''));
}

export function nameKey(text) {
    return text.toLowerCase().replace(NON_ALPHANUMERIC, '');
}
