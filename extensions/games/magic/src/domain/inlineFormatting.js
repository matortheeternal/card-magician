const EMPHASIS_PATTERN = /_([^_\n]+)_/g;
const STRONG_PATTERN = /\*([^*\n]+)\*/g;
const TOKEN_SEPARATOR = /\s+/;
const INLINE_MARKERS = '[_*]*';
const GAP_PATTERN = '(?:\\s*\\([^()]*\\))?\\s+';

function unwrapStrong(match, inner) {
    if (inner === '/' || /^\s/.test(inner)) return match;
    return inner;
}

export function stripInlineFormatting(text = '') {
    if (!text || (!text.includes('_') && !text.includes('*'))) return text;
    return text
        .replace(EMPHASIS_PATTERN, '$1')
        .replace(STRONG_PATTERN, unwrapStrong);
}

export function hasInlineFormatting(text = '') {
    return stripInlineFormatting(text) !== text;
}

export function wrapLocatorForRawText(baseLocator, rawText) {
    return {
        source: rawText,
        name: baseLocator.name,
        tokenPattern(token) {
            return `${INLINE_MARKERS}${baseLocator.tokenPattern(token)}${INLINE_MARKERS}`;
        },
        pattern(fragment) {
            const tokens = fragment.trim().split(TOKEN_SEPARATOR).filter(Boolean);
            return new RegExp(
                tokens.map(token => this.tokenPattern(token)).join(GAP_PATTERN)
            );
        },
        locate(fragment) {
            if (!fragment) return null;
            const match = this.source.match(this.pattern(fragment));
            if (!match) return null;
            return { start: match.index, end: match.index + match[0].length };
        }
    };
}
