const SINGLE_OPENING_PRECEDER = /^[\s(\[{—–“]$/;
const DOUBLE_OPENING_PRECEDER = /^[\s(\[{—–‘]$/;

function convertQuoteChar(char, prevChar) {
    if (char === '\'') {
        const opens = !prevChar || SINGLE_OPENING_PRECEDER.test(prevChar);
        return opens ? '‘' : '’';
    }
    if (char === '"') {
        const opens = !prevChar || DOUBLE_OPENING_PRECEDER.test(prevChar);
        return opens ? '“' : '”';
    }
    return char;
}

/**
 * Converts straight quotes in plain text to typographic quotes while tracking
 * the previous visible character across sequential chunks.
 *
 * @param {string} text
 * @param {string} [initialPrevChar='']
 * @returns {{ text: string, prevChar: string }}
 */
export function convertQuotesWithState(text, initialPrevChar = '') {
    if (!text) return { text: '', prevChar: initialPrevChar };
    if (!text.includes('\'') && !text.includes('"'))
        return { text, prevChar: text.slice(-1) };

    let prevChar = initialPrevChar;
    let out = '';
    for (const char of text) {
        const next = convertQuoteChar(char, prevChar);
        out += next;
        prevChar = next;
    }
    return { text: out, prevChar };
}

/**
 * Converts straight single and double quotes in plain text to typographic
 * quotes (single: ‘…’, apostrophe: ’, double: “…”).
 *
 * @param {string} text
 * @returns {string}
 */
export function typographicQuotes(text) {
    if (!text) return '';
    return convertQuotesWithState(text).text;
}
