import Oracle, { inferMechanics, renderReminderTemplate } from 'oracle-of-pie';
import {
    inferMechanicAffinities,
    inferMechanicAffinitiesAsync
} from './mechanicAffinities.js';
import { getCardModels } from './cardModels.js';
import { isOracleCard } from './oracleCardEligibility.js';
import { stripInlineFormatting } from './inlineFormatting.js';

const L = localize('game-magic');

const SELF_TYPES = [
    'creature', 'planeswalker', 'battle', 'land', 'artifact', 'enchantment'
];

let stockOracle;

export const mechanicFields = {
    keywords: 'customKeywords',
    actions: 'customKeywordActions',
    abilityWords: 'customAbilityWords',
    batchTerms: 'customBatchTerms',
    tokens: 'customTokens'
};

export function projectDefinitions(project) {
    return {
        keywords: project?.customKeywords ?? [],
        actions: project?.customKeywordActions ?? [],
        abilityWords: project?.customAbilityWords ?? [],
        batchTerms: project?.customBatchTerms ?? [],
        tokens: project?.customTokens ?? []
    };
}

const NORMAL_RARITIES = new Set(['common', 'uncommon', 'rare', 'mythic']);
const HELPER_TEMPLATE = /mechanic|emblem|token|dungeon|helper/i;

export function isHelperCard(card) {
    return getCardModels(card).some(face => {
        const rarity = face.rarity?.trim().toLowerCase();
        if (rarity && !NORMAL_RARITIES.has(rarity)) return true;
        return Boolean(face.template && HELPER_TEMPLATE.test(face.template));
    });
}

function plainFace(face) {
    if (!face.rulesText) return face;
    const rulesText = stripInlineFormatting(face.rulesText);
    if (rulesText === face.rulesText) return face;
    return { ...face, rulesText };
}

function collectCards(project, editorCard) {
    return project.cards.flatMap(card => {
        const source = editorCard?.baseCard === card ? editorCard : card;
        if (!isOracleCard(source)) return [];
        return [{ name: card.name, faces: getCardModels(source).map(plainFace) }];
    });
}

function discoverMechanics(cards) {
    stockOracle ??= new Oracle();
    const result = inferMechanics(cards, { oracle: stockOracle, includeEvidence: true });
    return [
        ...result.keywords.map(definition => ({ ...definition, kind: 'keywords' })),
        ...result.actions.map(definition => ({ ...definition, kind: 'actions' })),
        ...(result.abilityWords ?? [])
            .map(definition => ({ ...definition, kind: 'abilityWords' })),
        ...(result.batchTerms ?? [])
            .map(definition => ({ ...definition, kind: 'batchTerms' })),
        ...result.tokens.filter(definition => definition.reminder)
            .map(definition => ({ ...definition, kind: 'tokens' }))
    ];
}

export function mechanicReminders(definition) {
    const values = definition.reminders?.length
        ? definition.reminders
        : [definition.reminder ?? ''];
    return [...new Set(values.map(text => text.trim()).filter(Boolean))];
}

export function withMechanicReminders(definition, reminders) {
    const result = { ...definition, reminder: reminders[0] ?? '' };
    if (reminders.length > 1) result.reminders = reminders;
    if (reminders.length <= 1) delete result.reminders;
    return result;
}

export function entriesFor(project) {
    const definitions = projectDefinitions(project);
    return Object.keys(mechanicFields).flatMap(kind =>
        definitions[kind].map(definition => ({ kind, definition })));
}

function withDiscoveredTypes(definition, discovered = {}) {
    const reminderTypes = { ...discovered, ...definition.reminderTypes };
    if (!Object.keys(reminderTypes).length) return definition;
    return { ...definition, reminderTypes };
}

function withDiscoveredForms(definition, discovered = {}) {
    const reminderForms = { ...discovered, ...definition.reminderForms };
    if (!Object.keys(reminderForms).length) return definition;
    return { ...definition, reminderForms };
}

function typeCount(definition) {
    return Object.keys(definition.reminderTypes ?? {}).length;
}

function formCount(definition) {
    return Object.keys(definition.reminderForms ?? {}).length;
}

function isCoveredBySelfTemplate(text, templates) {
    return templates.some(template => SELF_TYPES.some(self =>
        renderReminderTemplate(template, { self }) === text));
}

function consolidateSelfReminders(existing, discovered) {
    const selfTemplates = discovered.filter(text => text.includes('{self}'));
    if (!selfTemplates.length) return [...new Set([...existing, ...discovered])];
    const kept = existing.filter(text => !isCoveredBySelfTemplate(text, selfTemplates));
    return [...new Set([...kept, ...discovered])];
}

function pruneMap(map, allowed) {
    if (!map) return undefined;
    const entries = Object.entries(map).filter(([key]) => allowed.has(key));
    return entries.length ? Object.fromEntries(entries) : undefined;
}

function withSpecialMetadata(definition, discovery) {
    const result = { ...definition };
    if (discovery.special && !result.special) result.special = true;
    if (discovery.linkedCard && !result.linkedCard)
        result.linkedCard = discovery.linkedCard;
    return result;
}

function mergeDiscovery(original, discovery) {
    const reminders = consolidateSelfReminders(
        mechanicReminders(original), mechanicReminders(discovery)
    );
    const allowed = new Set(reminders);
    const base = {
        ...original,
        reminderTypes: pruneMap(original.reminderTypes, allowed),
        reminderForms: pruneMap(original.reminderForms, allowed)
    };
    const definition = withMechanicReminders(base, reminders);
    const typed = withDiscoveredTypes(definition, discovery.reminderTypes);
    const formed = withDiscoveredForms(typed, discovery.reminderForms);
    return withSpecialMetadata(formed, discovery);
}

function isUnchanged(original, merged) {
    const before = mechanicReminders(original);
    const after = mechanicReminders(merged);
    return before.length === after.length
        && before.every((text, index) => text === after[index])
        && typeCount(original) === typeCount(merged)
        && formCount(original) === formCount(merged)
        && Boolean(original.special) === Boolean(merged.special)
        && (original.linkedCard ?? '') === (merged.linkedCard ?? '');
}

export function mergeDiscoveries(entries, discoveries) {
    const merged = [...entries];
    const indexes = new Map(entries.map((entry, index) =>
        [entry.definition.name.toLowerCase(), index]));
    for (const discovery of discoveries) {
        const { kind, name } = discovery;
        const key = name.toLowerCase();
        const index = indexes.get(key) ?? merged.length;
        const current = merged[index];
        if (current && current.kind !== kind) continue;
        const original = current?.definition ?? { name };
        const definition = mergeDiscovery(original, discovery);
        if (current && isUnchanged(original, definition)) continue;
        merged[index] = { kind, definition };
        indexes.set(key, index);
    }
    return merged;
}

export function autodetectMechanics(project, editorCard, entries) {
    const cards = collectCards(project, editorCard);
    const merged = mergeDiscoveries(entries, discoverMechanics(cards));
    return inferMechanicAffinities(merged, cards);
}

export async function autodetectMechanicsAsync(project, editorCard, entries, reporter) {
    const cards = collectCards(project, editorCard);
    const discoverWeight = Math.max(1, Math.round(cards.length * 0.2));
    reporter?.setMax(discoverWeight + cards.length);
    reporter?.setStatus(L`Scanning cards for mechanics…`);
    const merged = mergeDiscoveries(entries, discoverMechanics(cards));
    reporter?.increment(discoverWeight);
    reporter?.setStatus(L`Analyzing color affinity…`);
    return await inferMechanicAffinitiesAsync(merged, cards, {
        onCard: card => {
            reporter?.setOperation(card.name ?? '');
            reporter?.increment();
        }
    });
}
