export const ANY_COLOR_MANA_PATTERN
    = /\b(?:any (?:one )?color|any combination of colors|chosen color)\b/i;

export const ANY_TYPE_MANA_PATTERN
    = /\b(?:any (?:one )?type|any combination of (?:mana )?types)\b/i;

const REMINDER_TEXT_PATTERN = /\([^()]*\)/g;
const QUOTED_TEXT_PATTERN = /"[^"]*"|“[^”]*”/g;
const ADD_ANY_COLOR_MANA_PATTERN = new RegExp(
    '\\badds?\\b(?:(?!\\bspend\\b)[^.\\n])*?\\bmana\\s+(?:of|in)\\s+(?:the\\s+)?'
    + `(?:${ANY_COLOR_MANA_PATTERN.source}|${ANY_TYPE_MANA_PATTERN.source})`,
    'i'
);

export function addsAnyColorMana(rulesText) {
    if (!rulesText) return false;
    const stripped = rulesText
        .replace(REMINDER_TEXT_PATTERN, '')
        .replace(QUOTED_TEXT_PATTERN, '');
    return ADD_ANY_COLOR_MANA_PATTERN.test(stripped);
}
