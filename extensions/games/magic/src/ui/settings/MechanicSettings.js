import {
    autodetectMechanics, entriesFor, isHelperCard, mechanicFields, mechanicReminders,
    withMechanicReminders
} from '../../domain/projectMechanics.js';
import { countMechanicReminders } from '../../domain/reminderCounts.js';
import './mechanicSettings.css';
import html from './mechanicSettings.html.js';

const L = localize('game-magic');
const kinds = {
    keywords: L`Ability`,
    actions: L`Action`,
    specialActions: L`Special action`,
    abilityWords: L`Ability word`,
    batchTerms: L`Batching`,
    tokens: L`Token`
};
const arrowDirections = { ArrowDown: 1, ArrowUp: -1 };

function displayKind(entry) {
    if (!entry) return 'keywords';
    if (entry.kind === 'actions' && entry.definition.special) return 'specialActions';
    return entry.kind;
}

function storageKind(kind) {
    return kind === 'specialActions' ? 'actions' : kind;
}

function supportsLinkedCard(kind) {
    return kind === 'tokens' || kind === 'specialActions';
}

function supportsReminders(kind) {
    return kind !== 'specialActions' && kind !== 'abilityWords';
}

export default class MechanicSettings extends CardMagicianSettings {
    static id = 'cm-mechanic-settings';
    static parentId = 'cm-project-settings';
    static label = L`Custom Mechanics`;
    static groupWeight = 150;
    #selected = null;
    #updatingRows = false;
    model = { draft: { name: '', kind: 'keywords', reminders: [] } };

    static hide() {
        return !window.activeProject;
    }

    static search(query) {
        const fields = [{ label: this.label }, { label: L`Ability` }];
        return fields.filter(field => this.fieldMatches(field, query));
    }

    get project() {
        return window.activeProject;
    }

    get fields() {
        const colors = { W: L`White`, U: L`Blue`, B: L`Black`, R: L`Red`, G: L`Green` };
        return [
            { id: 'name', label: L`Name`, eventKey: 'sl-change' },
            { id: 'kind', label: L`Mechanic type`, type: 'select',
                options: Object.entries(kinds).map(([id, name]) => ({ id, name })) },
            { id: 'linkedCard', label: L`Linked card`, type: 'card-picker',
                filter: isHelperCard },
            { id: 'tiers', label: L`Color affinity`, type: 'color-affinity',
                options: Object.entries(colors).map(([id, name]) => ({
                    id, name,
                    icon: activeGame.symbols.resolveColorSymbolIcon(id.toLowerCase())
                })) },
            { id: 'reminders', label: L`Reminder texts`, type: 'reminder-texts' }
        ];
    }

    get list() {
        return this.querySelector('cm-list-view');
    }

    get nameInput() {
        return this.querySelector('form-field[field-id="name"] sl-input');
    }

    get removeButton() {
        return this.querySelector('[data-click-action="remove"]');
    }

    get status() {
        return this.querySelector('[role="status"]');
    }

    get noContentPrompt() {
        return this.querySelector('.no-content-prompt');
    }

    get reminderField() {
        return this.querySelector('cm-reminder-texts');
    }

    get linkedCardFormField() {
        return this.querySelector('form-field[field-id="linkedCard"]');
    }

    get remindersFormField() {
        return this.querySelector('form-field[field-id="reminders"]');
    }

    syncKindFields() {
        const { kind } = this.model.draft;
        this.linkedCardFormField.hidden = !supportsLinkedCard(kind);
        this.remindersFormField.hidden = !supportsReminders(kind);
    }

    bind() {
        this.handleEvents('click', {
            scan: () => this.scan(),
            newMechanic: () => this.newMechanic(),
            remove: () => this.remove()
        });
        this.on('cm-field-changed', () => {
            this.syncKindFields();
            this.autosave();
        });
        this.on('row-selected', event => {
            if (!this.#updatingRows) this.selectEntry(event.detail.row?.original);
        });
        this.list.addEventListener('keydown', event => {
            const offset = arrowDirections[event.key];
            if (!offset) return;
            event.preventDefault();
            this.list.moveSelection(offset);
        });
    }

    async newMechanic() {
        const entry = { kind: 'keywords', definition: { name: '', reminder: '' } };
        this.persist([...entriesFor(this.project), entry]);
        this.refreshList(entry);
        const input = this.nameInput;
        await input.updateComplete;
        input.focus();
    }

    scan() {
        const entries = entriesFor(this.project);
        const editor = window.activeEditorCard;
        const merged = autodetectMechanics(this.project, editor, entries);
        const updated = merged.filter(entry => !entries.includes(entry));
        if (!updated.length) {
            this.status.textContent = L`No new mechanics, reminders, or affinity found.`;
            return;
        }
        this.persist(merged);
        this.refreshList(this.#selected ?? updated[0]);
        this.status.textContent = L`Updated ${updated.length} mechanics.`;
    }

    refreshList(preferred, renderDraft = true) {
        this.#updatingRows = true;
        this.list.rows = entriesFor(this.project);
        this.#updatingRows = false;
        this.updateNoContentPrompt();
        const current = this.list.rows.find(entry =>
            entry.definition === preferred?.definition)
            ?? this.list.rows.find(entry =>
                entry.kind === preferred?.kind
                && entry.definition.name === preferred.definition.name);
        this.selectEntry(current ?? this.list.activeRows[0]?.original, renderDraft);
    }

    updateNoContentPrompt() {
        const empty = this.list.rows.length === 0;
        this.list.hidden = empty;
        this.noContentPrompt.hidden = !empty;
    }

    selectEntry(entry, renderDraft = true) {
        this.#selected = entry ?? null;
        const index = this.list.activeRows.findIndex(row => row.original === entry);
        this.list.selection = index < 0 ? [] : [index];
        if (renderDraft) this.renderDraft(entry);
    }

    renderDraft(entry) {
        const definition = entry?.definition ?? {};
        const types = definition.reminderTypes ?? {};
        const forms = definition.reminderForms ?? {};
        const counts = entry
            ? countMechanicReminders(this.project, entry.kind, definition) : {};
        this.model.draft = {
            name: definition.name ?? '',
            kind: displayKind(entry),
            linkedCard: definition.linkedCard ?? '',
            reminders: mechanicReminders(definition).map(text => ({
                text,
                type: Object.hasOwn(types, text) ? types[text] : 'other',
                form: Object.hasOwn(forms, text) ? forms[text] : 'general',
                count: counts[text]
            })),
            tiers: definition.tiers
        };
        changed(this.model, 'draft');
        this.syncKindFields();
        this.removeButton.hidden = !entry;
    }

    autosave() {
        const name = this.model.draft.name.trim();
        const old = this.#selected;
        if (!name && !old) return;
        if (this.isDuplicateName(name)) return this.reportDuplicateName();
        this.nameInput.setCustomValidity('');
        const entry = this.draftEntry(name, old);
        this.persist(this.entriesWithSaved(old, entry));
        this.updateSavedEntry(old, entry);
        this.reminderField?.setCounts(
            countMechanicReminders(this.project, entry.kind, entry.definition)
        );
    }

    isDuplicateName(name) {
        if (!name) return false;
        const lowerName = name.toLowerCase();
        const selectedDefinition = this.#selected?.definition;
        return entriesFor(this.project).some(({ definition }) =>
            definition !== selectedDefinition
            && definition.name.toLowerCase() === lowerName);
    }

    reportDuplicateName() {
        const message = L`A mechanic with this name is already configured.`;
        this.nameInput.setCustomValidity(message);
        this.nameInput.reportValidity();
    }

    draftEntry(name, old) {
        const { kind, reminders, tiers, linkedCard } = this.model.draft;
        const storedKind = storageKind(kind);
        const metadata = old?.kind === storedKind ? old.definition : {};
        const activeReminders = supportsReminders(kind) ? reminders : [];
        const texts = [...new Set(activeReminders.map(reminder => reminder.text))];
        const definition = withMechanicReminders({ ...metadata, name }, texts);
        this.applyKindMetadata(definition, kind, linkedCard);
        this.applyReminderTypes(definition, activeReminders);
        this.applyReminderForms(definition, activeReminders);
        if (tiers !== undefined) definition.tiers = tiers;
        return { kind: storedKind, definition };
    }

    applyKindMetadata(definition, kind, linkedCard) {
        delete definition.special;
        delete definition.linkedCard;
        if (kind === 'specialActions') definition.special = true;
        if (supportsLinkedCard(kind) && linkedCard) definition.linkedCard = linkedCard;
    }

    applyReminderTypes(definition, reminders) {
        const typed = reminders.filter(reminder => reminder.type !== 'other');
        definition.reminderTypes = Object.fromEntries(typed.map(({ text, type }) =>
            [text, type]));
        if (!typed.length) delete definition.reminderTypes;
    }

    applyReminderForms(definition, reminders) {
        const marked = reminders.filter(reminder =>
            reminder.form && reminder.form !== 'general');
        definition.reminderForms = Object.fromEntries(marked.map(({ text, form }) =>
            [text, form]));
        if (!marked.length) delete definition.reminderForms;
    }

    entriesWithSaved(old, entry) {
        const entries = entriesFor(this.project);
        if (!old) return [...entries, entry];
        return entries.map(item => item.definition === old.definition ? entry : item);
    }

    updateSavedEntry(old, entry) {
        if (displayKind(old) === displayKind(entry)
            && old?.definition.name === entry.definition.name) {
            old.definition = entry.definition;
            return;
        }
        this.refreshList(entry, false);
        this.removeButton.hidden = false;
    }

    async remove() {
        const selected = this.#selected;
        const project = this.project;
        if (!selected) return;
        const { name } = selected.definition;
        const prompt = name
            ? L`Remove mechanic ${name}?` : L`Remove unnamed mechanic?`;
        if (!await dialog.confirm(prompt)) return;
        if (project !== this.project) return;
        const entries = entriesFor(project)
            .filter(entry => entry.definition !== selected.definition);
        this.persist(entries);
        this.refreshList();
    }

    persist(entries) {
        for (const [kind, key] of Object.entries(mechanicFields)) {
            this.project[key] = entries.filter(entry => entry.kind === kind)
                .map(entry => entry.definition);
        }
        changed(this.project, Object.values(mechanicFields));
        this.project.updateCardKeywords();
        this.emit('project-changed');
    }

    render() {
        this.innerHTML = html;
        this.list.columns = [
            { id: 'name', label: L`Name`, data: entry => entry.definition.name },
            { id: 'type', label: L`Type`, data: entry => kinds[displayKind(entry)] }
        ];
        this.refreshList();
    }
}
