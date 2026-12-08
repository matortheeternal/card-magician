import {
    CreateTokenEffect, Keyword, KeywordActionEffect, RulesDefinitions,
    canonRemindersFor, canonTokenRemindersFor, normalizeReminderText,
    renderReminderTemplate, templateContextFor
} from 'oracle-of-pie';
import { mechanicReminders, projectDefinitions } from './projectMechanics.js';
import { shouldRecommendReminder } from './reminderPolicy.js';
import { phraseReminderOccurrences } from './phraseReminderOccurrences.js';

const PARENTHETICAL = /\([^()]*\)/g;
const FOLLOWING_REMINDER = /^\.?([ \t]*\(([^()]+)\))/;
const MULTI_OBJECT = new RegExp(
    '\\b(?:up to |two|three|four|five|cards|creatures|permanents|'
    + 'artifacts|enchantments|lands|targets)\\b', 'i'
);

let canonDefinitions;

function getCanonDefinitions() {
    canonDefinitions ??= RulesDefinitions.withDefaults({});
    return canonDefinitions;
}

function getCanonDefinition(kind, name) {
    const canon = getCanonDefinitions();
    if (kind === 'keywords') return canon.keywords.definitionFor(name);
    if (kind === 'actions') return canon.actions.definitionFor(name);
    return canon.tokens.definitionsNamedIn(name)[0] ?? null;
}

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

function* tokenSpans(effect, span) {
    for (const token of effect.tokenDefinitions) {
        yield {
            kind: 'tokens',
            name: token.key,
            label: token.name,
            node: effect,
            span,
            last: true
        };
    }
}

function leafMatches(child, span, last) {
    if (child instanceof Keyword)
        return [{ kind: 'keywords', name: child.name, node: child, span, last }];
    if (child instanceof KeywordActionEffect)
        return [{ kind: 'actions', name: child.action, node: child, span, last: true }];
    if (child instanceof CreateTokenEffect && child.tokenDefinitions.length)
        return [...tokenSpans(child, span)];
    return null;
}

function* withOwner(matches, owner, ownerSpan, preserveExisting = false) {
    for (const match of matches) {
        if (preserveExisting && match.owner) {
            yield match;
            continue;
        }
        yield { ...match, owner, ownerSpan };
    }
}

function* matchedSpans(node, range, locator, masked) {
    let offset = range.start;
    for (const child of node.children) {
        const span = locate(child, locator, masked, offset, range.end);
        if (!span) continue;
        offset = span.end;
        const leaf = leafMatches(child, span, child === node.children.at(-1));
        if (leaf) {
            yield* leaf;
            continue;
        }
        const matches = matchedSpans(child, span, locator, masked);
        if (child === node.keywords) {
            yield* withOwner(matches, node, range);
            continue;
        }
        if (node.effects?.length) {
            yield* withOwner(matches, node, range, true);
            continue;
        }
        yield* matches;
    }
}

function actionUsage(node, owner) {
    if (node.repetitions || (owner?.effects?.length ?? 0) > 1) return 'inline';
    if (MULTI_OBJECT.test(node.objects?.raw ?? '')) return 'inline';
    return 'standalone';
}

function usageOf(match) {
    if (match.kind === 'actions') return actionUsage(match.node, match.owner);
    const { owner } = match;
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
    const insertion = source[anchor] === '.' ? anchor + 1 : anchor;
    return readReminder(source, span.end) ?? readReminder(source, anchor)
        ?? { start: insertion, end: insertion, current: '' };
}

function oracleDefinitionFor(kind, name, oracle) {
    if (!oracle) return getCanonDefinition(kind, name);
    if (kind === 'keywords') return oracle.definitions.keywords.definitionFor(name);
    if (kind === 'actions') return oracle.definitions.actions.definitionFor(name);
    return oracle.definitions.tokens.definitionsNamedIn(name)[0] ?? null;
}

function contextFor(match, card, oracle) {
    if (match.kind === 'tokens') return { parameters: [], self: null, subtypes: [] };
    const definition = oracleDefinitionFor(match.kind, match.name, oracle);
    const rawValues = definition?.valuesFor(match.node) ?? {};
    return templateContextFor(match.node, card, rawValues);
}

function occurrenceForm(match, context) {
    if (match.kind === 'tokens')
        return match.node.createdToken ? 'singular' : 'general';
    const parameters = context.parameters ?? [];
    if (parameters.some(entry => entry.parameter?.value === 1)) return 'singular';
    const hasX = parameters.some(({ parameter }) =>
        parameter?.isX || (parameter?.isMana && parameter.raw.includes('{X}')));
    return hasX ? 'variable' : 'general';
}

function mapValue(map, key, fallback) {
    return map && Object.hasOwn(map, key) ? map[key] : fallback;
}

function variantFor(template, definition, context, activeForm) {
    const form = mapValue(definition.reminderForms, template, 'general');
    if (form !== 'general' && form !== activeForm) return null;
    const text = renderReminderTemplate(template, context);
    if (text === null) return null;
    const type = mapValue(definition.reminderTypes, template, 'other');
    return { text, template, type, form };
}

function projectVariants(definition, context, activeForm) {
    if (!definition) return [];
    return mechanicReminders(definition)
        .map(template => variantFor(template, definition, context, activeForm))
        .filter(Boolean);
}

function formPriority(option, activeForm) {
    if (activeForm === 'general') return 0;
    return option.form === activeForm ? 0 : 1;
}

function variantPriority(option, usage) {
    if (option.type === usage) return 0;
    if (option.type === 'other') return 1;
    return 2;
}

function compareVariants(a, b, usage, activeForm) {
    return formPriority(a, activeForm) - formPriority(b, activeForm)
        || variantPriority(a, usage) - variantPriority(b, usage);
}

function canonVariantsFor(kind, name, context, activeForm) {
    const canon = getCanonDefinition(kind, name);
    const catalog = kind === 'tokens'
        ? canonTokenRemindersFor(name) : canonRemindersFor(name);
    const templates = catalog?.reminders ?? canon?.reminders ?? [];
    if (!templates.length) return [];
    const def = {
        reminders: templates,
        reminderTypes: catalog?.reminderTypes,
        reminderForms: catalog?.reminderForms
    };
    return projectVariants(def, context, activeForm).map(variant => ({
        ...variant,
        type: variant.type === 'other' ? 'static' : variant.type
    }));
}

function appendUnique(options, variants) {
    for (const variant of variants) {
        if (!options.some(option => option.text === variant.text))
            options.push(variant);
    }
}

function reminderOptions(match, usage, definition, context, policyContext) {
    const activeForm = occurrenceForm(match, context);
    const sorted = projectVariants(definition, context, activeForm).sort((a, b) =>
        compareVariants(a, b, usage, activeForm));
    const options = [];
    appendUnique(options, sorted);
    const canon = canonVariantsFor(match.kind, match.name, context, activeForm)
        .sort((a, b) => compareVariants(a, b, usage, activeForm));
    appendUnique(options, canon);
    const recommend = shouldRecommendReminder(match.name, {
        ...policyContext,
        kind: match.kind,
        isCustom: Boolean(definition)
    });
    return { options, recommended: recommend ? (options[0]?.text ?? '') : '' };
}

export function* matchedOccurrences(parsed) {
    const { locator, text } = parsed;
    const source = locator.source;
    const masked = source.replace(PARENTHETICAL, value => ' '.repeat(value.length));
    let offset = 0;
    for (const ability of text.abilities.flatMap(node => [node, ...node.modes])) {
        const range = locate(ability, locator, masked, offset, source.length);
        if (!range) continue;
        offset = range.end;
        yield* matchedSpans(ability, range, locator, masked);
    }
}

function definitionMap(entries) {
    return new Map(entries
        .filter(definition => !definition.disabled && definition.name?.trim())
        .map(definition => [definition.name.toLowerCase(), definition]));
}

function isSpecialAction(match, definition) {
    if (match.kind !== 'actions') return false;
    const source = definition ?? match.node.definition
        ?? getCanonDefinition('actions', match.name);
    return Boolean(source?.special);
}

function occurrenceFor(parsed, match, definitions, oracle, policyContext) {
    const { source } = parsed.locator;
    const { span } = match;
    const usage = usageOf(match);
    const definition = definitions[match.kind].get(match.name);
    const range = editRange(source, match, usage);
    if (isSpecialAction(match, definition) && !range.current) return null;
    const context = contextFor(match, parsed.card, oracle);
    const variants = reminderOptions(match, usage, definition, context, policyContext);
    const lineStart = source.lastIndexOf('\n', span.start - 1) + 1;
    const lineEnd = source.indexOf('\n', span.end);
    return {
        ...range,
        keyword: match.label ?? source.slice(span.start, span.end),
        line: source.slice(lineStart, lineEnd < 0 ? source.length : lineEnd),
        lineNumber: source.slice(0, lineStart).split('\n').length,
        column: span.start - lineStart,
        ...variants
    };
}

export function reminderOccurrences(parsed, project, oracle, rarity = 'common') {
    const defs = projectDefinitions(project);
    const definitions = Object.fromEntries(
        Object.entries(defs).map(([kind, entries]) => [kind, definitionMap(entries)])
    );
    const policyContext = { project, rarity };
    const occurrences = [];
    for (const match of matchedOccurrences(parsed)) {
        const item = occurrenceFor(parsed, match, definitions, oracle, policyContext);
        if (item) occurrences.push(item);
    }
    const phraseItems = phraseReminderOccurrences(
        parsed.locator.source, defs.batchTerms ?? [], policyContext, occurrences
    );
    return [...occurrences, ...phraseItems].sort((a, b) => a.start - b.start);
}

export function sameReminder(left, right) {
    return normalizeReminderText(left).toLowerCase()
        === normalizeReminderText(right).toLowerCase();
}

export function matchReminderState(parsed, match, oracle) {
    const { source } = parsed.locator;
    const range = editRange(source, match, usageOf(match));
    const context = contextFor(match, parsed.card, oracle);
    return { range, context };
}

function rewriteEdit(parsed, match, oracle, oldTemplate, newTemplate) {
    const { range, context } = matchReminderState(parsed, match, oracle);
    if (!range.current) return null;
    const expected = renderReminderTemplate(oldTemplate, context);
    if (expected === null || !sameReminder(range.current, expected))
        return null;
    const rendered = newTemplate ? renderReminderTemplate(newTemplate, context) : '';
    if (rendered === null) return null;
    const replacement = rendered ? ` (${rendered})` : '';
    return { start: range.start, end: range.end, replacement };
}

export function rewriteReminderInText(parsed, oracle, name, oldTemplate, newTemplate) {
    const wanted = name.toLowerCase();
    const { source } = parsed.locator;
    const edits = [];
    for (const match of matchedOccurrences(parsed)) {
        if (match.name !== wanted) continue;
        const edit = rewriteEdit(parsed, match, oracle, oldTemplate, newTemplate);
        if (edit) edits.push(edit);
    }
    if (!edits.length) return source;
    let result = source;
    for (const edit of edits.sort((a, b) => b.start - a.start))
        result = result.slice(0, edit.start) + edit.replacement + result.slice(edit.end);
    return result;
}
