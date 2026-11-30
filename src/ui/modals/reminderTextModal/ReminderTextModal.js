import Modal from '../Modal.js';
import { getActiveModal, registerModal } from '../modalManager.js';
import { applyReminderEdits } from '../../components/fieldComponents/reminderEdits.js';
import { escapeHTML } from '../../../shared/htmlUtils.js';

const L = localize('reminder-text-modal');

export default class ReminderTextModal extends Modal {
    static id = 'cm-reminder-text-modal';
    title = L`Reminder text`;
    capturesHotkeys = true;

    get model() { return this.draft; }

    get preview() { return this.querySelector('.rules-text-preview pre'); }

    get firstTrigger() {
        return this.querySelector('cm-reminder-text-choice')?.trigger;
    }

    get cancelButton() {
        return this.querySelector('sl-button[data-click-action="close"]');
    }

    get applyButton() {
        return this.querySelector('sl-button[data-click-action="apply"]');
    }

    connectedCallback() {
        this.fieldsForOccurrences = this.data.occurrences.map((occurrence, index) => ({
            id: String(index),
            label: L`Reminder for ${occurrence.keyword}`,
            type: 'reminder-text-choice',
            occurrence
        }));
        this.draft = Object.fromEntries(this.fields.map(({ id, occurrence }) =>
            [id, occurrence.current]));
        super.connectedCallback();
        this.updatePreview();
        this.setAttribute('role', 'dialog');
        this.setAttribute('aria-modal', 'true');
        this.setAttribute('aria-label', this.title);
        void this.focusFirstControl();
    }

    get fields() { return this.fieldsForOccurrences; }

    get onClickHandlers() {
        return { ...super.onClickHandlers, apply: () => this.apply() };
    }

    bind() {
        super.bind();
        this.on('cm-field-changed', () => this.updatePreview());
        this.on('keydown', event => this.onKeyDown(event));
    }

    async focusFirstControl() {
        const control = this.firstTrigger ?? this.cancelButton;
        await control.updateComplete;
        if (getActiveModal() === this) control.focus();
    }

    onKeyDown(event) {
        if (event.defaultPrevented || event.isComposing) return;
        if (event.target.closest('sl-dropdown[open]')) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            this.close();
            return;
        }
        if (event.key === 'Tab') this.wrapFocus(event);
    }

    wrapFocus(event) {
        const first = this.firstTrigger ?? this.cancelButton;
        const last = this.fields.length ? this.applyButton : this.cancelButton;
        if (document.activeElement !== (event.shiftKey ? first : last)) return;
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
    }

    close() {
        super.close();
        this.data.onClose();
    }

    get choices() {
        return this.fields.map(({ id, occurrence }) => ({
            ...occurrence, text: this.draft[id]
        }));
    }

    updatePreview() {
        const { value } = applyReminderEdits(this.data.code, 0, 0, this.choices);
        this.preview.textContent = value;
    }

    apply() {
        this.close();
        this.data.onApply(this.choices);
    }

    renderChoices() {
        if (!this.fields.length)
            return `<p>${escapeHTML(L`No keywords found on this face.`)}</p>`;
        return this.fields.map(({ id }) =>
            `<form-field field-id="${id}"></form-field>`).join('');
    }

    renderBody() {
        const title = escapeHTML(L`Rules text preview`);
        return `
            <div class="reminder-choices">${this.renderChoices()}</div>
            <section class="rules-text-preview"
                     aria-labelledby="rules-text-preview-label">
                <h3 id="rules-text-preview-label">${title}</h3>
                <pre></pre>
            </section>`;
    }

    renderActions() {
        return `
            <sl-button data-click-action="close">${L`Cancel`}</sl-button>
            <sl-button data-click-action="apply" variant="primary"
                       ${this.fields.length ? '' : 'disabled'}>
                ${L`Apply`}
            </sl-button>`;
    }
}

registerModal(ReminderTextModal);
