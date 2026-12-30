const L = localize('magic-rules-text-toolbar');

function replaceSelection(code, start, end, text) {
    const caret = start + text.length;
    return {
        value: code.slice(0, start) + text + code.slice(end),
        selection: { start: caret, end: caret }
    };
}

function toggleWrapSelection(code, start, end, marker) {
    const size = marker.length;
    const selected = code.slice(start, end);
    const wrappedOutside = start >= size
        && code.slice(start - size, start) === marker
        && code.slice(end, end + size) === marker;
    if (wrappedOutside) {
        return {
            value: code.slice(0, start - size) + selected + code.slice(end + size),
            selection: { start: start - size, end: end - size }
        };
    }
    const wrappedInside = selected.length >= size * 2
        && selected.startsWith(marker)
        && selected.endsWith(marker);
    if (wrappedInside) {
        const inner = selected.slice(size, -size);
        return {
            value: code.slice(0, start) + inner + code.slice(end),
            selection: { start, end: start + inner.length }
        };
    }
    return {
        value: code.slice(0, start) + marker + selected + marker + code.slice(end),
        selection: { start: start + size, end: end + size }
    };
}

function modifierKeyShortcut(key) {
    return {
        label: `Ctrl+${key.toUpperCase()}`,
        matches: event => event.key.toLowerCase() === key
            && (event.ctrlKey || event.metaKey)
            && !event.altKey
            && !event.shiftKey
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

const bold = {
    glyph: 'B',
    className: 'format-bold',
    label: () => L`Bold`,
    shortcut: modifierKeyShortcut('b'),
    edit: (code, start, end) => toggleWrapSelection(code, start, end, '*')
};

const italic = {
    glyph: 'I',
    className: 'format-italic',
    label: () => L`Italic`,
    shortcut: modifierKeyShortcut('i'),
    edit: (code, start, end) => toggleWrapSelection(code, start, end, '_')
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

const d20 = structureCommand(
    'd20', () => L`Roll table`,
    'Roll a d20.\n1—9 | First result.\n10—19 | Second result.\n20 | Third result.',
    'First result.'
);

function customColorCommand({ id, name }) {
    return symbolCommand(id, () => L`Insert ${name} mana`);
}

function primary() {
    return [
        symbolCommand('1', () => L`Insert generic mana`),
        symbolCommand('W', () => L`Insert white mana`),
        symbolCommand('U', () => L`Insert blue mana`),
        symbolCommand('B', () => L`Insert black mana`),
        symbolCommand('R', () => L`Insert red mana`),
        symbolCommand('G', () => L`Insert green mana`),
        ...activeGame.colors.custom.map(customColorCommand),
        symbolCommand('T', () => L`Insert tap symbol`),
        symbolCommand('E', () => L`Insert energy symbol`),
        emDash,
        bold,
        italic
    ];
}

const baseHybrids = [
    'W/U', 'U/B', 'B/R', 'R/G', 'G/W', 'W/B', 'U/R', 'B/G', 'R/W', 'G/U'
];

function customHybridsWith(first, laterColors) {
    return laterColors.filter(second => first.isCustom || second.isCustom)
        .map(second => `${first.id}/${second.id}`);
}

function twoColorHybrids(colors) {
    const custom = colors.flatMap((first, index) =>
        customHybridsWith(first, colors.slice(index + 1)));
    return [...baseHybrids, ...custom];
}

function prefixedSymbols(prefix, ids) {
    return ids.map(id => symbolCommand(`${prefix}/${id}`));
}

function numberSymbols(from, to) {
    return Array.from({ length: to - from + 1 }, (_, index) =>
        symbolCommand(String(from + index)));
}

function extra() {
    const colors = activeGame.colors.all;
    const ids = colors.map(color => color.id);
    return [
        ...numberSymbols(2, 9),
        symbolCommand('X'),
        ...twoColorHybrids(colors).map(key => symbolCommand(key)),
        symbolCommand('C'),
        symbolCommand('S'),
        symbolCommand('Q'),
        symbolCommand('TK'),
        symbolCommand('P'),
        symbolCommand('H'),
        ...prefixedSymbols('H', ids),
        ...numberSymbols(10, 20),
        ...prefixedSymbols('2', ids),
        ...prefixedSymbols('C', ids),
        symbolCommand('0'),
        symbolCommand('Y'),
        symbolCommand('Z'),
    ];
}

export const rulesTextToolbar = {
    get primary() {
        return primary();
    },
    get extra() {
        return extra();
    },
    reminders: true,
    structures: [modalList('\n'), leveler, station, d20]
};

export const mechanicRulesTextToolbar = {
    get primary() {
        return primary();
    },
    get extra() {
        return extra();
    },
    reminders: true,
    structures: [modalList('\n\n')]
};
