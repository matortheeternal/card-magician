import FieldComponent from './FieldComponent.js';
import { emit } from '../../../shared/htmlUtils.js';
import { openModal } from '../../modals/modalManager.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';
import { beforeExit } from '../../../lifecycle.js';
import {
    rewriteMechanicReminders
} from '../../../domain/projects/rewriteMechanicReminders.js';
import * as progress from '../../systems/progressSystem.js';
import {
    buildHighlightFragment,
    buildReplaceDiffFragment,
    closestReminder
} from './reminderDiff.js';
import { fieldHTML, rowHTML } from './reminderTextsField.html.js';

const L = localize('reminder-texts-field');
const TYPE_OPTIONS = {
    keywords: {
        static: L`Static`, granted: L`Granted`, anthem: L`Anthem`, other: L`Other`
    },
    actions: {
        standalone: L`Standalone`, inline: L`Inline`, other: L`Other`
    },
    batchTerms: null,
    tokens: null
};
const FORM_OPTIONS = {
    keywords: { general: L`Any value`, singular: L`When 1`, variable: L`When X` },
    actions: { general: L`Any value`, singular: L`When 1`, variable: L`When X` },
    tokens: { general: L`Any value`, singular: L`When 1` }
};
let showDifferences = true;

function setButtonLabel(button, label) {
    const body = button.querySelector(':scope > button > [data-slot="body"]') ?? button;
    body.textContent = label;
}

export default class ReminderTextsField extends FieldComponent {
    static tagName = 'cm-reminder-texts';
    eventKey = 'cm-reminders-change';
    #committing = false;

    static matches(field) { return field.type === 'reminder-texts'; }

    get list() { return this.querySelector('.reminder-rows'); }
    get dialog() { return this.querySelector('ltc-dialog'); }
    get operation() { return this.dialog.querySelector('ltc-select'); }
    get replaceDiff() { return this.dialog.querySelector('.replace-diff'); }
    get diffButton() {
        return this.querySelector('[data-click-action="toggleDifferences"]');
    }
    get replaceButtons() {
        return this.list.querySelectorAll('[data-click-action="replaceReminder"]');
    }
    get applyButton() { return this.dialog.querySelector('[data-click-action="apply"]'); }

    get kind() { return this.model?.kind ?? 'keywords'; }
    get typeOptions() { return TYPE_OPTIONS[this.kind] ?? null; }
    get formOptions() { return FORM_OPTIONS[this.kind] ?? FORM_OPTIONS.keywords; }

    bind() {
        super.bind();
        this.watch('kind', this.model, 'kind', () => this.syncRowControls());
        this.handleEvents('click', {
            add: () => this.add(),
            toggleDifferences: () => this.toggleDifferences(),
            editReminder: event => this.edit(event.target.closest('.reminder-row')),
            removeReminder: event => this.remove(event.target.closest('.reminder-row')),
            replaceReminder: event => this.replace(event.target.closest('.reminder-row')),
            cancel: () => this.dialog.hide(),
            apply: () => this.applyRemoval()
        });
        this.on('change', event => {
            if (this.list.contains(event.target)) this.commit();
            if (event.target === this.operation) this.updateReplaceDiff();
        });
    }

    getChangedValue(event) { return event.detail; }

    promptText(title, defaultValue = '') {
        return new Promise(resolve => {
            openModal('cm-edit-reminder-modal', {
                title,
                text: defaultValue,
                mechanicName: this.model.name.trim(),
                onSave: text => resolve(text),
                onClose: () => resolve('')
            });
        });
    }

    async add() {
        const text = await this.promptText(L`Add reminder`);
        if (!text) return;
        this.addRow({ text });
        this.commit();
    }

    async edit(row) {
        const current = this.rowText(row);
        const text = await this.promptText(L`Edit reminder`, current);
        if (!text || text === current) return;
        row.dataset.text = text;
        this.refreshHighlights();
        this.commit();
    }

    async onChange(event) {
        this.#committing = true;
        try {
            await super.onChange(event);
        } finally {
            this.#committing = false;
        }
    }

    render() {
        this.innerHTML = fieldHTML(this.field.label);
        this.loadValue();
    }

    loadValue() {
        if (this.#committing) return;
        this.list.replaceChildren();
        for (const entry of this.value ?? []) this.addRow(entry);
        this.refreshHighlights();
        this.updateReplaceButtons();
    }

    addRow({ text, type = 'other', form = 'general', count }) {
        const row = document.createElement('div');
        row.className = 'reminder-row';
        row.dataset.text = text;
        row.innerHTML = rowHTML;
        this.configureRowSelects(row, type, form);
        this.reminderText(row).textContent = text;
        this.setRowCount(row, count);
        this.list.append(row);
        return row;
    }

    configureRowSelects(row, type, form) {
        const typeSelect = row.querySelector('[data-role="type"]');
        const formSelect = row.querySelector('[data-role="form"]');
        typeSelect.hidden = !this.typeOptions;
        if (this.typeOptions)
            this.populateSelect(typeSelect, this.typeOptions, type, 'other');
        this.populateSelect(formSelect, this.formOptions, form, 'general');
    }

    syncRowControls() {
        for (const row of this.list.children) {
            const type = row.querySelector('[data-role="type"]').value;
            const form = row.querySelector('[data-role="form"]').value;
            this.configureRowSelects(row, type, form);
        }
    }

    setCounts(counts) {
        for (const row of this.list.children)
            this.setRowCount(row, counts[this.rowText(row)]);
    }

    setRowCount(row, count) {
        const badge = row.querySelector('.reminder-count');
        const show = typeof count === 'number';
        row.dataset.count = show ? String(count) : '';
        badge.hidden = !show;
        if (show) badge.textContent = count === 1 ? L`1 card` : L`${count} cards`;
    }

    renderRowDiff(row, reference) {
        const target = this.reminderText(row);
        const text = this.rowText(row);
        if (!reference) {
            target.textContent = text;
            return;
        }
        target.replaceChildren(buildHighlightFragment(reference, text));
    }

    toggleDifferences() {
        showDifferences = !showDifferences;
        this.refreshHighlights();
    }

    refreshHighlights() {
        const rows = [...this.list.children];
        this.diffButton.hidden = rows.length < 2;
        setButtonLabel(
            this.diffButton, showDifferences ? L`Hide differences` : L`Show differences`
        );
        this.diffButton.setAttribute('aria-pressed', String(showDifferences));
        const seen = [];
        for (const row of rows) {
            const text = this.rowText(row);
            const reference = showDifferences ? closestReminder(text, seen) : null;
            this.renderRowDiff(row, reference);
            seen.push(text);
        }
    }

    populateSelect(select, options, value, fallback) {
        const items = Object.entries(options).map(([id, label]) => ({ id, label }));
        const render = (element, item) => Object.assign(element, {
            value: item.id, textContent: item.label
        });
        select.provision({ items, render });
        select.value = Object.hasOwn(options, value) ? value : fallback;
    }

    commit() {
        const values = [...this.list.children].map(row => ({
            text: this.rowText(row),
            type: this.typeOptions
                ? row.querySelector('[data-role="type"]').value : 'other',
            form: row.querySelector('[data-role="form"]').value
        }));
        this.refreshHighlights();
        this.updateReplaceButtons();
        emit(this, this.eventKey, values);
    }

    reminderText(row) { return row.querySelector(':scope > p'); }
    rowText(row) { return row.dataset.text ?? this.reminderText(row).textContent; }

    replacementsFor(row) {
        const text = this.rowText(row);
        const values = [...this.list.children].map(item => this.rowText(item));
        return [...new Set(values)].filter(value => value !== text);
    }

    updateReplaceButtons() {
        for (const button of this.replaceButtons) {
            const row = button.closest('.reminder-row');
            button.disabled = !this.replacementsFor(row).length;
        }
    }

    async remove(row) {
        const text = this.rowText(row);
        if (!this.model.name.trim()) return this.finishRemoval(row);
        if (row.dataset.count === '0') {
            if (!await dialog.confirm(L`Remove this reminder?`)) return;
            if (this.isConnected && row.isConnected) this.finishRemoval(row);
            return;
        }
        this.prepareDialog(row, text, 'remove');
        this.populateSelect(this.operation, {
            keep: L`Leave card text as written`,
            delete: L`Delete matching reminders from cards`
        }, 'keep', 'keep');
        this.dialog.show();
    }

    replace(row) {
        const alternatives = this.replacementsFor(row);
        if (!alternatives.length) return;
        this.prepareDialog(row, this.rowText(row), 'replace', alternatives);
        const options = Object.fromEntries(
            alternatives.map((text, index) => [String(index), text])
        );
        this.populateSelect(this.operation, options, '0', '0');
        this.updateReplaceDiff();
        this.dialog.show();
    }

    updateReplaceDiff() {
        const pending = this.pendingRemoval;
        const replacement = pending?.mode === 'replace'
            ? pending.alternatives[this.operation.value] : null;
        this.replaceDiff.hidden = !replacement;
        if (!replacement) return;
        this.replaceDiff.replaceChildren(
            buildReplaceDiffFragment(pending.text, replacement)
        );
    }

    prepareDialog(row, text, mode, alternatives = []) {
        this.pendingRemoval = { row, text, mode, alternatives };
        const replacing = mode === 'replace';
        const label = replacing ? L`Replace reminder` : L`Remove reminder`;
        this.dialog.label = label;
        setButtonLabel(this.applyButton, label);
        this.applyButton.color = replacing ? 'primary' : 'danger';
        this.operation.label = replacing ? L`Replacement reminder`
            : L`Matching reminder text on cards`;
        this.replaceDiff.hidden = true;
    }

    finishRemoval(row) {
        row.remove();
        this.commit();
    }

    async applyRemoval() {
        if (!this.pendingRemoval || this.applyButton.loading) return;
        const { row, text, mode, alternatives } = this.pendingRemoval;
        const choice = this.operation.value;
        const replacement = alternatives[choice];
        const valid = mode === 'replace' ? Boolean(replacement)
            : ['keep', 'delete'].includes(choice);
        if (!valid) return;
        this.applyButton.loading = true;
        const pending = this.rewriteAndRemove(row, text, choice, replacement);
        const unregister = beforeExit(() => pending, () => true);
        try {
            await pending;
        } catch (error) {
            createReporter({ unit: 'ReminderTextsField' })('rewrite', error);
            await dialog.alert(L`Could not update the matching cards.`);
        } finally {
            unregister();
            this.applyButton.loading = false;
        }
    }

    async rewriteAndRemove(row, text, choice, replacement) {
        if (choice !== 'keep') await this.dialog.hide();
        const title = replacement ? L`Replacing reminder` : L`Removing reminder`;
        const complete = choice === 'keep' || await progress.run({ title }, reporter =>
            rewriteMechanicReminders(window.activeProject, this.model.name.trim(), text,
                                     replacement, reporter));
        if (!complete || !this.isConnected) return;
        this.finishRemoval(row);
        if (choice === 'keep') await this.dialog.hide();
    }
}

registerField(ReminderTextsField);
