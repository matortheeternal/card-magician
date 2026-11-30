import { Keyword } from 'oracle-of-pie';
import { mechanicReminders, projectDefinitions } from './projectMechanics.js';

const STOCK_REMINDERS = {
    flying: 'This creature can’t be blocked except by creatures with flying or reach.',
    haste: 'This creature can attack and {T} as soon as it comes under your control.',
    trample: 'This creature can deal excess combat damage to the player or planeswalker'
        + ' it’s attacking.'
};
const PARENTHETICAL = /\([^()]*\)/g;
const FOLLOWING_REMINDER = /^\.?([ \t]*\(([^()]+)\))/;

function locate(node, locator, masked, start, limit) {
    if (!node.raw) return null;
    const pattern = new RegExp(locator.pattern(node.raw).source, 'gi');
    pattern.lastIndex = start;
    for (const match of locator.source.matchAll(pattern)) {
        const end = match.index + match[0].length;
        if (end > limit) return null;
        if (masked[match.index] === locator.source[match.index])
            return { start: match.index, end };
    }
    return null;
}

function* keywordSpans(node, range, locator, masked) {
    let offset = range.start;
    for (const child of node.children) {
        const span = locate(child, locator, masked, offset, range.end);
        if (!span) continue;
        offset = span.end;
        if (child instanceof Keyword) {
            yield { keyword: child, span, last: child === node.children.at(-1) };
            continue;
        }
        const matches = keywordSpans(child, span, locator, masked);
        if (child !== node.keywords) {
            yield* matches;
            continue;
        }
        for (const match of matches) yield { ...match, owner: node, ownerSpan: range };
    }
}

function usageOf(owner) {
    if (owner?.isKeywordAbility) return 'static';
    if (!owner?.grantsKeywords) return 'other';
    return owner.subject?.isMass ? 'anthem' : 'granted';
}

function readReminder(source, offset) {
    const match = source.slice(offset).match(FOLLOWING_REMINDER);
    if (!match) return null;
    const end = offset + match[0].length;
    return { start: end - match[1].length, end, current: match[2] };
}

function editRange(source, { span, last, owner, ownerSpan }, usage) {
    const anchor = last && (usage === 'static' || owner?.grantsKeywords)
        ? ownerSpan.end : span.end;
    return readReminder(source, span.end) ?? readReminder(source, anchor)
        ?? { start: anchor, end: anchor, current: '' };
}

function projectVariants(definition) {
    if (!definition) return [];
    const types = definition.reminderTypes ?? {};
    return mechanicReminders(definition).map(text => ({
        text, type: Object.hasOwn(types, text) ? types[text] : 'other'
    }));
}

function variantPriority(option, usage) {
    if (option.type === usage) return 0;
    if (option.type === 'other') return 1;
    return 2;
}

function reminderOptions(name, usage, definition) {
    const options = projectVariants(definition).sort((a, b) =>
        variantPriority(a, usage) - variantPriority(b, usage));
    const recommended = options[0]?.text ?? '';
    if (!Object.hasOwn(STOCK_REMINDERS, name)) return { options, recommended };
    const text = STOCK_REMINDERS[name];
    if (!options.some(option => option.text === text))
        options.push({ text, type: 'static' });
    return { options, recommended };
}

function occurrenceFor(source, match, definitions) {
    const { keyword, span, owner } = match;
    const usage = usageOf(owner);
    const variants = reminderOptions(keyword.name, usage, definitions.get(keyword.name));
    const lineStart = source.lastIndexOf('\n', span.start - 1) + 1;
    const lineEnd = source.indexOf('\n', span.end);
    return {
        ...editRange(source, match, usage),
        keyword: source.slice(span.start, span.end),
        line: source.slice(lineStart, lineEnd < 0 ? source.length : lineEnd),
        lineNumber: source.slice(0, lineStart).split('\n').length,
        column: span.start - lineStart,
        ...variants
    };
}

export function reminderOccurrences(parsed, project) {
    const { locator, text } = parsed;
    const source = locator.source;
    const masked = source.replace(PARENTHETICAL, value => ' '.repeat(value.length));
    const definitions = new Map(projectDefinitions(project).keywords
        .filter(definition => !definition.disabled)
        .map(definition => [definition.name.toLowerCase(), definition]));
    const occurrences = [];
    let offset = 0;
    for (const ability of text.abilities.flatMap(node => [node, ...node.modes])) {
        const range = locate(ability, locator, masked, offset, source.length);
        if (!range) continue;
        offset = range.end;
        for (const match of keywordSpans(ability, range, locator, masked))
            occurrences.push(occurrenceFor(source, match, definitions));
    }
    return occurrences;
}
