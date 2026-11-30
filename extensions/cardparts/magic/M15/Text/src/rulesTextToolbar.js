const L = localize('magic-rules-text-toolbar');

function replaceSelection(code, start, end, text) {
    const caret = start + text.length;
    return {
        value: code.slice(0, start) + text + code.slice(end),
        selection: { start: caret, end: caret }
    };
}

function symbolCommand(key, label) {
    const symbol = `{${key}}`;
    return {
        glyph: symbol,
        label: label ?? (() => L`Insert symbol ${symbol}`),
        symbol,
        edit: (code, start, end) => replaceSelection(code, start, end, symbol)
    };
}

const emDash = {
    glyph: '—',
    label: () => L`Insert em dash`,
    shortcut: {
        label: 'Alt+Shift+Minus',
        matches: event => event.code === 'Minus' && event.altKey && event.shiftKey
            && !event.ctrlKey && !event.metaKey
    },
    edit: (code, start, end) => replaceSelection(code, start, end, '—')
};

function paragraphSeparator(code) {
    if (!code || code.endsWith('\n\n')) return '';
    return code.endsWith('\n') ? '\n' : '\n\n';
}

export function structureCommand(id, label, template, placeholder) {
    return {
        id,
        label,
        edit(code) {
            const prefix = code + paragraphSeparator(code);
            const start = prefix.length + template.indexOf(placeholder);
            return {
                value: prefix + template,
                selection: { start, end: start + placeholder.length }
            };
        }
    };
}

export function modalList(lineBreak) {
    return structureCommand(
        'modal', () => L`Modal list`,
        `Choose one —${lineBreak}- First mode.\n- Second mode.`, 'First mode.');
}

const leveler = structureCommand(
    'leveler', () => L`Leveler`,
    'Level up {1}\nLEVEL 1-2 2/2\nFirst level ability.'
        + '\nLEVEL 3+ 3/3\nSecond level ability.',
    'First level ability.'
);

const station = structureCommand(
    'station', () => L`Station`,
    'Station\n3+ | First station ability.\n6+ | Second station ability.',
    'First station ability.'
);

const primary = [
    symbolCommand('1', () => L`Insert generic mana`),
    symbolCommand('W', () => L`Insert white mana`),
    symbolCommand('U', () => L`Insert blue mana`),
    symbolCommand('B', () => L`Insert black mana`),
    symbolCommand('R', () => L`Insert red mana`),
    symbolCommand('G', () => L`Insert green mana`),
    symbolCommand('T', () => L`Insert tap symbol`),
    symbolCommand('E', () => L`Insert energy symbol`),
    emDash
];

const colors = [...'WUBRG'];
const twoColorHybrids = [
    'W/U', 'U/B', 'B/R', 'R/G', 'G/W', 'W/B', 'U/R', 'B/G', 'R/W', 'G/U'
];

const extra = [
    ...Array.from({ length: 8 }, (_, index) => symbolCommand(String(index + 2))),
    symbolCommand('X'),
    ...twoColorHybrids.map(key => symbolCommand(key)),
    symbolCommand('C'),
    symbolCommand('S'),
    symbolCommand('Q'),
    ...colors.map(color => symbolCommand(`H/${color}`)),
    ...Array.from({ length: 11 }, (_, index) => symbolCommand(String(index + 10))),
    ...colors.map(color => symbolCommand(`2/${color}`)),
    ...colors.map(color => symbolCommand(`C/${color}`)),
    symbolCommand('0'),
    symbolCommand('Y'),
    symbolCommand('Z'),
];

export const rulesTextToolbar = {
    primary,
    extra,
    reminders: true,
    structures: [modalList('\n'), leveler, station]
};

export const mechanicRulesTextToolbar = {
    primary,
    extra,
    reminders: true,
    structures: [modalList('\n\n')]
};
