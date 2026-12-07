import Modal from '../Modal.js';
import { getActiveModal, registerModal } from '../modalManager.js';
import { escapeHTML } from '../../../shared/htmlUtils.js';

const L = localize('edit-reminder-modal');

function renderPreviewSegments(segments) {
    const fragment = document.createDocumentFragment();
    for (const segment of segments) {
        if (!segment.key) {
            fragment.append(document.createTextNode(segment.text));
            continue;
        }
        const mark = document.createElement('mark');
        mark.textContent = segment.text;
        fragment.append(mark);
    }
    return fragment;
}

export default class EditReminderModal extends Modal {
    static id = 'cm-edit-reminder-modal';
    capturesHotkeys = true;
    #saved = false;

    get model() {
        return this.draft;
    }

    get fields() {
        return [{ id: 'text', label: L`Reminder text`, type: 'reminder-template' }];
    }

    get textarea() {
        return this.querySelector('cm-reminder-template sl-textarea');
    }

    get previewSection() {
        return this.querySelector('.reminder-previews');
    }

    get previewList() {
        return this.querySelector('.reminder-previews dl');
    }

    get saveButton() {
        return this.querySelector('sl-button[data-click-action="save"]');
    }

    get onClickHandlers() {
        return { ...super.onClickHandlers, save: () => this.save() };
    }

    connectedCallback() {
        this.title = this.data.title ?? L`Edit reminder`;
        this.draft = { text: this.data.text ?? '' };
        super.connectedCallback();
        this.updatePreviews();
        this.updateSaveState();
        this.setAttribute('role', 'dialog');
        this.setAttribute('aria-modal', 'true');
        this.setAttribute('aria-label', this.title);
        void this.focusTextarea();
    }

    bind() {
        super.bind();
        this.on('cm-field-changed', () => {
            this.updatePreviews();
            this.updateSaveState();
        });
        this.on('keydown', event => this.onKeyDown(event));
    }

    async focusTextarea() {
        const area = this.textarea;
        if (!area) return;
        await area.updateComplete;
        if (getActiveModal() !== this) return;
        area.focus();
        const end = area.value.length;
        area.input?.setSelectionRange(end, end);
    }

    onKeyDown(event) {
        if (event.defaultPrevented || event.isComposing) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            this.close();
            return;
        }
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            event.preventDefault();
            this.save();
        }
    }

    updateSaveState() {
        this.saveButton.disabled = !this.draft.text.trim();
    }

    updatePreviews() {
        const previewer = window.activeGame?.oracleAssistance?.previewReminderTemplate;
        const previews = previewer?.(this.draft.text, this.data.mechanicName) ?? [];
        this.previewSection.hidden = !previews.length;
        this.previewList.replaceChildren();
        for (const { label, segments } of previews) {
            const term = document.createElement('dt');
            term.textContent = label;
            const detail = document.createElement('dd');
            detail.append(renderPreviewSegments(segments));
            this.previewList.append(term, detail);
        }
    }

    save() {
        const text = this.draft.text.trim();
        if (!text) return;
        this.#saved = true;
        this.close();
        this.data.onSave?.(text);
    }

    close() {
        super.close();
        if (!this.#saved) this.data.onClose?.();
    }

    renderBody() {
        const heading = escapeHTML(L`Preview`);
        return `
            <form-field field-id="text"></form-field>
            <section class="reminder-previews" hidden
                     aria-labelledby="reminder-previews-label">
                <h3 id="reminder-previews-label">${heading}</h3>
                <dl></dl>
            </section>`;
    }

    renderActions() {
        return `
            <sl-button data-click-action="close">${L`Cancel`}</sl-button>
            <sl-button data-click-action="save" variant="primary">${L`Save`}</sl-button>`;
    }
}

registerModal(EditReminderModal);
