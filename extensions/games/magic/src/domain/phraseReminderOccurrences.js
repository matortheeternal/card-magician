import {
    CANON_BATCH_REMINDERS,
    CANON_CONCEPT_REMINDERS
} from 'oracle-of-pie';
import { mechanicReminders } from './projectMechanics.js';
import { shouldRecommendReminder } from './reminderPolicy.js';

const PARENTHETICAL = /\([^()]*\)/g;
const FOLLOWING_REMINDER = /^[ \t]*\(([^()]+)\)/;
const SENTENCE_END = /[.!\n]/;
const TRAILING_LETTER = /[a-z]$/i;
const REGEX_SPECIAL = /[.*+?^${}()|[\]\\]/g;

function escapeRegex(text) {
    return text.replace(REGEX_SPECIAL, '\\$&');
}

function phrasePattern(phrases) {
    const parts = phrases.map(phrase => {
        const escaped = escapeRegex(phrase);
        const plural = TRAILING_LETTER.test(phrase) ? 's?' : '';
        return `${escaped}${plural}`;
    });
    return new RegExp(`(?<!\\w)(?:${parts.join('|')})(?!\\w)`, 'i');
}

function sentenceEndAfter(masked, index) {
    const rest = masked.slice(index);
    const match = rest.match(SENTENCE_END);
    if (!match) return masked.length;
    const end = index + match.index;
    return masked[end] === '\n' ? end : end + 1;
}

function editRangeAt(source, anchor) {
    const match = source.slice(anchor).match(FOLLOWING_REMINDER);
    if (!match) return { start: anchor, end: anchor, current: '' };
    return { start: anchor, end: anchor + match[0].length, current: match[1] };
}

function lineMetadata(source, index) {
    const lineStart = source.lastIndexOf('\n', index - 1) + 1;
    const lineEnd = source.indexOf('\n', index);
    return {
        line: source.slice(lineStart, lineEnd < 0 ? source.length : lineEnd),
        lineNumber: source.slice(0, lineStart).split('\n').length,
        column: index - lineStart
    };
}

function customDescriptors(customBatchTerms) {
    const descriptors = [];
    for (const definition of customBatchTerms) {
        const name = definition.name?.trim();
        const reminders = mechanicReminders(definition);
        if (definition.disabled || !name || !reminders.length) continue;
        descriptors.push({
            key: name.toLowerCase(),
            name,
            phrases: [name],
            reminders,
            isCustom: true
        });
    }
    return descriptors;
}

function buildDescriptors(customBatchTerms) {
    const descriptors = customDescriptors(customBatchTerms);
    const customKeys = new Set(descriptors.map(item => item.key));
    for (const [key, entry] of Object.entries(CANON_BATCH_REMINDERS)) {
        if (customKeys.has(key)) continue;
        descriptors.push({
            key,
            name: entry.name,
            phrases: [entry.name],
            reminders: entry.reminders,
            isCustom: false
        });
    }
    for (const [key, entry] of Object.entries(CANON_CONCEPT_REMINDERS)) {
        descriptors.push({
            key,
            name: entry.name,
            phrases: entry.phrases ?? [entry.name],
            reminders: entry.reminders,
            isCustom: false
        });
    }
    return descriptors;
}

function occurrenceForDescriptor(source, masked, descriptor, policyContext) {
    const match = masked.match(phrasePattern(descriptor.phrases));
    if (!match) return null;
    const anchor = sentenceEndAfter(masked, match.index + match[0].length);
    const range = editRangeAt(source, anchor);
    const options = descriptor.reminders.map(text => ({
        text, template: text, type: 'other', form: 'general'
    }));
    const recommend = shouldRecommendReminder(descriptor.key, {
        ...policyContext,
        isCustom: descriptor.isCustom
    });
    return {
        ...range,
        keyword: descriptor.name,
        ...lineMetadata(source, match.index),
        options,
        recommended: recommend ? (options[0]?.text ?? '') : ''
    };
}

export function phraseReminderOccurrences(
    source, customBatchTerms, policyContext, existing = []
) {
    const masked = source.replace(PARENTHETICAL, value => ' '.repeat(value.length));
    const claimed = existing.filter(item => item.current);
    const covered = new Set(claimed.map(item => item.start));
    const occurrences = [];
    for (const descriptor of buildDescriptors(customBatchTerms)) {
        const item = occurrenceForDescriptor(source, masked, descriptor, policyContext);
        if (!item || covered.has(item.start)) continue;
        covered.add(item.start);
        occurrences.push(item);
    }
    return occurrences;
}
