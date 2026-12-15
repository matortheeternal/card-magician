const MANA_SYMBOL_TOKEN = /\{([^{}]+)\}/g;
const VARIABLE_SYMBOLS = new Set(['X', 'Y', 'Z']);
const PHYREXIAN_SUFFIX = /\/P$/;
const BASIC_LAND_MANA = new Map([
    ['plains', 'W'],
    ['island', 'U'],
    ['swamp', 'B'],
    ['mountain', 'R'],
    ['forest', 'G']
]);
const TAP_ADD_LINE = /\{T\}\s*:\s*Add\s+([^.\n]+)/gi;
const ANY_COLOR_PHRASE = /\b(?:any (?:one )?color|chosen color)\b/i;
const CHOICE_SEPARATOR = /\s+or\s+/i;
const VALID_MANA_SYMBOL = /^(?:[WUBRGC]|\d+)$/;

function normalizeSymbol(rawSymbol) {
    const upper = rawSymbol.trim().toUpperCase().replace(PHYREXIAN_SUFFIX, '');
    if (!upper || VARIABLE_SYMBOLS.has(upper)) return '';
    return `{${upper}}`;
}

export function manaValueOf(model) {
    const value = Number(model?.manaCost?.cmc);
    if (!Number.isFinite(value) || value < 0) return 0;
    return value;
}

export function advancedCostOf(model) {
    const raw = model?.manaCost?.toString?.(true, false) ?? '';
    if (!raw) return 0;
    const symbols = Array.from(
        raw.matchAll(MANA_SYMBOL_TOKEN),
        match => normalizeSymbol(match[1])
    ).filter(Boolean);
    return symbols.length ? symbols.join('') : 0;
}

function basicLandColors(subtypes) {
    return subtypes
        .map(subtype => BASIC_LAND_MANA.get(subtype.toLowerCase()))
        .filter(Boolean);
}

function formatChoiceOption(clause) {
    if (ANY_COLOR_PHRASE.test(clause)) return '{Any}';
    const symbols = Array.from(
        clause.matchAll(MANA_SYMBOL_TOKEN),
        match => match[1].trim().toUpperCase()
    ).filter(symbol => VALID_MANA_SYMBOL.test(symbol));
    return symbols.map(symbol => `{${symbol}}`).join('');
}

function parseTapAddAbilities(rulesText) {
    const abilities = [];
    for (const match of String(rulesText ?? '').matchAll(TAP_ADD_LINE)) {
        const options = match[1]
            .split(CHOICE_SEPARATOR)
            .map(formatChoiceOption)
            .filter(Boolean);
        if (!options.length) continue;
        abilities.push(`:${options.join('|')}`);
    }
    return abilities;
}

export function producedManaOf(model, subtypes, isLand) {
    const entries = new Set();
    if (isLand) {
        const basicColors = [...new Set(basicLandColors(subtypes))];
        for (const color of basicColors) entries.add(`:{${color}}`);
    }
    for (const ability of parseTapAddAbilities(model?.rulesText))
        entries.add(ability);
    return [...entries];
}
