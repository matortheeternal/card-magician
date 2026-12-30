import tokenConverters from './tokenConverters.js';

const FIRST_LINE_PATTERN = /^([^\n]+)/;
const QUOTED_TEXT_PATTERN = /^["“](.+?)["”]$/;
const CITATION_PATTERN = /^(--|—)/;
const MULTILINE_REMINDER = /\([^()]*\n[^()]*\)/g;
const REMINDER_LINE_BREAK = /[ \t]*\r?\n[ \t]*/g;
const LEADING_NEWLINES_PATTERN = /^\n+/;

function makeCitation(content, options) {
    const cssClass = options.card?.citationStyle || 'italic';
    return `<cite class="${cssClass}">${content}</cite>`;
}

function rewriteLine(line, lineConverters = []) {
    for (const converter of lineConverters) {
        const match = converter.match(line);
        if (match) return converter.convert(match);
    }
    return line;
}

const ParagraphConverter = {
    match(str) {
        return str.match(FIRST_LINE_PATTERN);
    },
    convert(match, options) {
        const line = rewriteLine(match[1], options.lineConverters);
        if (options.state) options.state.prevChar = '';
        const content = convertText(line, tokenConverters, options);
        const useQuoteTag = content.match(QUOTED_TEXT_PATTERN);
        const useCiteTag = content.match(CITATION_PATTERN);
        if (useCiteTag) return makeCitation(content, options);
        if (useQuoteTag) return `<q>“${useQuoteTag[1]}”</q>`;
        return `<p>${content}</p>`;
    }
};

function chomp(str, match) {
    const res = str.slice(match[0].length);
    const newlineMatch = res.match(LEADING_NEWLINES_PATTERN);
    return newlineMatch ? res.slice(newlineMatch[0].length) : res;
}

function convertText(text, converters, options = {}) {
    let remainingStr = text;
    let result = '';

    function getConverter() {
        for (const converter of converters) {
            const match = converter.match(remainingStr, result, options);
            if (match) return [converter, match];
        }
        return [null, null];
    }

    while (remainingStr.length) {
        const [converter, match] = getConverter();
        if (!match) {
            const context = remainingStr.slice(0, 10);
            throw new Error(`Failed to convert ${context}`);
        }
        result += converter.convert(match, options);
        remainingStr = chomp(remainingStr, match);
    }
    return result;
}

/**
 * @typedef StructureConverter
 * @property {function(string): RegExpMatchArray | null} match
 * @property {function(RegExpMatchArray): string} convert
 */

/**
 * @typedef LineConverter
 * @property {function(string): RegExpMatchArray | null} match
 * @property {function(RegExpMatchArray): string} convert
 *   Returns the rewritten line, which is then token converted.
 */

/**
 * @typedef TextToHTMLOptions
 * @property {Array<StructureConverter>} structureConverters
 *   An ordered list of structural converters.
 *   Converters are checked in order: first match wins.
 * @property {Array<LineConverter>} lineConverters
 *   An ordered list of converters that rewrite each paragraph line,
 *   including lines nested inside structures. First match wins.
 * @property {Array} outputSymbols
 *   If provided, symbol objects encountered during token conversion
 *   are pushed into this array.
 */

/**
 * Converts MTG-style rules or flavor text into HTML paragraphs.
 *
 * Behavior:
 * - Input text is escaped.
 * - Then text is processed in two phases:
 *   1. Structural conversion, where the first matching structureConverter is applied.
 *   2. Line rewriting, where the first matching lineConverter is applied.
 *   3. Token conversion (inline, left-to-right) using the global token converters.
 *
 * @param {string} text - Raw rules or flavor text.
 * @param {Object} card - The card object being rendered.
 * @param {TextToHTMLOptions} [options={}] - Optional configuration object.
 *
 * @returns {string} An HTML string.
 */
export default function textToHTML(text, card, {
    outputSymbols = [],
    structureConverters = [],
    lineConverters = [],
    forcedStructure = false
} = {}) {
    if (!text || !text.length) return '';

    const convertParagraphs = str => {
        if (!str || !str.length) return '';
        const paragraphOptions = { state: {}, card, outputSymbols, lineConverters };
        return str.split(/\n+/).filter(Boolean).map(paragraph => {
            const match = ParagraphConverter.match(paragraph);
            if (!match) {
                const context = str.slice(0, 10);
                throw new Error(`Failed to convert paragraph ${context}`);
            }
            return ParagraphConverter.convert(match, paragraphOptions);
        }).join('\n');
    };

    const convertInline = str => {
        if (!str || !str.length) return '';
        return convertText(str, tokenConverters, { state: {}, card, outputSymbols });
    };

    const convertLine = str => {
        if (!str || !str.length) return '';
        return convertInline(rewriteLine(str, lineConverters));
    };

    const options = {
        state: {},
        convertParagraphs,
        convertInline,
        convertLine,
        card,
        outputSymbols,
        lineConverters,
        forcedStructure
    };
    const converters = [...structureConverters, ParagraphConverter];
    const content = text.trim().replace(MULTILINE_REMINDER, reminder =>
        reminder.replace(REMINDER_LINE_BREAK, ' '));
    return convertText(content, converters, options);
}
