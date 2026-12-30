const WHITESPACE_PATTERN = /^\s+/;
const SYMBOL_RUN_PATTERN = /^([^ {_*]+)?((?:{[^{}]+})+)([^ {[)_*]+)?/;
const LOYALTY_SHIELD_PATTERN = /^([^ {[_*]+)?\[((?:0|[+−-](?:\d+|[Xx])))\]([^ {[)_*]+)?/;
const LEGEND_NAME_PATTERN = /^(LEGENDNAME|@)/;
const CARD_NAME_PATTERN = /^(CARDNAME|~)/;
const HTML_TAG_PATTERN = /^<\/?[a-z][^>]*>/i;
const TEXT_RUN_PATTERN = /^[^\s{[)*_”<]+/;

function escapeHTML(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export const WhitespaceConverter = {
    match(str) {
        return str.match(WHITESPACE_PATTERN);
    },
    convert(match, { state } = {}) {
        if (state) state.prevChar = match[0].slice(-1);
        return match[0];
    }
};

export const UnderscoreConverter = {
    match(str) {
        return str.match(/^_/);
    },
    convert(match, { state }) {
        state.inEmphasis = !state.inEmphasis;
        return state.inEmphasis
            ? '<em>' + match[0].slice(1)
            : match[0].slice(1) + '</em>';
    }
};

export const AsteriskConverter = {
    match(str) {
        return str.match(/^\*/);
    },
    convert(match, { state }) {
        state.inStrong = !state.inStrong;
        return state.inStrong
            ? '<strong>' + match[0].slice(1)
            : match[0].slice(1) + '</strong>';
    }
};

export const ParenthesisConverter = {
    match(str, res, { state }) {
        return state.inItalics
            ? str.match(/^\)/)
            : str.match(/^\(/);
    },
    convert(match, { state }) {
        state.inItalics = !state.inItalics;
        state.prevChar = match[0];
        return state.inItalics
            ? '<i>' + match[0]
            : match[0] + '</i>';
    }
};

export const HtmlTagConverter = {
    match(str) {
        return str.match(HTML_TAG_PATTERN);
    },
    convert(match) {
        return match[0];
    }
};

function wrapSymbolBlock(prefixText, body, suffixText, state) {
    const prefix = prefixText
        ? activeGame.convertQuotesWithState(prefixText, state?.prevChar).text
        : '';
    const suffix = activeGame.convertQuotesWithState(suffixText || '', '#');
    if (state) state.prevChar = suffix.prevChar;
    return `<span class="symbol-block">${prefix}${body}${suffix.text}</span>`;
}

export const LoyaltyShieldConverter = {
    match(str) {
        return str.match(LOYALTY_SHIELD_PATTERN);
    },
    convert(match, { state, card }) {
        const render = card.loyaltyShieldToHTML
            ?? activeGame.symbols?.loyaltyShieldToHTML;
        const shield = render ? render(match[2]) : `[${match[2]}]`;
        return wrapSymbolBlock(match[1], shield, match[3], state);
    }
};

export const SymbolConverter = {
    match(str) {
        return str.match(SYMBOL_RUN_PATTERN);
    },
    convert(match, { state, card, outputSymbols }) {
        const ordered = card.symbolOrder !== 'custom';
        const symbols = card.parseSymbols(match[2], ordered);
        outputSymbols.push(...symbols);
        return wrapSymbolBlock(match[1], card.symbolsToHTML(symbols), match[3], state);
    }
};

export const LegendNameConverter = {
    match(str) {
        return str.match(LEGEND_NAME_PATTERN);
    },
    convert(match, { state, card }) {
        const name = activeGame.typographicQuotes(card.getLegendName());
        if (state && name) state.prevChar = name.slice(-1);
        return escapeHTML(name);
    }
};

export const CardNameConverter = {
    match(str) {
        return str.match(CARD_NAME_PATTERN);
    },
    convert(match, { state, card }) {
        const name = activeGame.typographicQuotes(card.name);
        if (state && name) state.prevChar = name.slice(-1);
        return escapeHTML(name);
    }
};

export const FallbackConverter = {
    match(str) {
        return str.match(TEXT_RUN_PATTERN)
            || str.match(/^./);
    },
    convert(match, { state } = {}) {
        const { text, prevChar } = activeGame.convertQuotesWithState(
            match[0], state?.prevChar
        );
        if (state) state.prevChar = prevChar;
        return text;
    }
};

export default [
    WhitespaceConverter,
    UnderscoreConverter,
    AsteriskConverter,
    ParenthesisConverter,
    HtmlTagConverter,
    LoyaltyShieldConverter,
    SymbolConverter,
    LegendNameConverter,
    CardNameConverter,
    FallbackConverter
];
