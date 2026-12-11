import { withMechanicReminders } from '../../domain/projectMechanics.js';

export function displayKind(entry) {
    if (!entry) return 'keywords';
    if (entry.kind === 'actions' && entry.definition.special) return 'specialActions';
    return entry.kind;
}

export function storageKind(kind) {
    return kind === 'specialActions' ? 'actions' : kind;
}

export function supportsLinkedCard(kind) {
    return kind === 'tokens' || kind === 'specialActions';
}

export function supportsReminders(kind) {
    return kind !== 'specialActions' && kind !== 'abilityWords';
}

function applyKindMetadata(definition, kind, linkedCard) {
    delete definition.special;
    delete definition.linkedCard;
    if (kind === 'specialActions') definition.special = true;
    if (supportsLinkedCard(kind) && linkedCard) definition.linkedCard = linkedCard;
}

function applyReminderTypes(definition, reminders) {
    const typed = reminders.filter(reminder => reminder.type !== 'other');
    definition.reminderTypes = Object.fromEntries(typed.map(({ text, type }) =>
        [text, type]));
    if (!typed.length) delete definition.reminderTypes;
}

function applyReminderForms(definition, reminders) {
    const marked = reminders.filter(reminder =>
        reminder.form && reminder.form !== 'general');
    definition.reminderForms = Object.fromEntries(marked.map(({ text, form }) =>
        [text, form]));
    if (!marked.length) delete definition.reminderForms;
}

export function buildDraftEntry(draft, name, old) {
    const { kind, reminders, tiers, linkedCard } = draft;
    const storedKind = storageKind(kind);
    const metadata = old?.kind === storedKind ? old.definition : {};
    const activeReminders = supportsReminders(kind) ? reminders : [];
    const texts = [...new Set(activeReminders.map(reminder => reminder.text))];
    const definition = withMechanicReminders({ ...metadata, name }, texts);
    applyKindMetadata(definition, kind, linkedCard);
    applyReminderTypes(definition, activeReminders);
    applyReminderForms(definition, activeReminders);
    if (tiers !== undefined) definition.tiers = tiers;
    return { kind: storedKind, definition };
}
