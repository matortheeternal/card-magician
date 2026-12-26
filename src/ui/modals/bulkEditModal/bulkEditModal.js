import Modal from '../Modal.js';
import { registerModal } from '../modalManager.js';
import { initializeFields } from '../../systems/fieldSystem.js';
import { flushPendingCardEdits } from '../../systems/cardEditingSystem.js';
import * as history from '../../systems/historySystem.js';
import planBulkEdit from '../../../domain/card/bulkEdit/planBulkEdit.js';
import { bulkEditFields, optionFields } from './bulkEditFields.js';
import targetCards, { scopeField } from '../cardScope.js';
import './BulkActionRow.js';

const L = localize('automate-modal');

function matchesPreview(left, right) {
    return left.length === right.length && left.every((change, index) => {
        const other = right[index];
        return change.card === other.card
            && JSON.stringify(change.modelPath) === JSON.stringify(other.modelPath)
            && JSON.stringify(change.oldValues) === JSON.stringify(other.oldValues)
            && JSON.stringify(change.newValues) === JSON.stringify(other.newValues);
    });
}

function affectedCards(changes) {
    return [...new Set(changes.map(change => change.card))];
}

function setButtonLabel(button, label) {
    const body = button.querySelector(':scope > button > [data-slot="body"]') ?? button;
    body.textContent = label;
}

export default class BulkEditModal extends Modal {
    static id = 'cm-bulk-edit-modal';
    title = L`Bulk Edit`;
    capturesHotkeys = true;
    fields = [scopeField()];
    busy = false;
    preview = null;

    connectedCallback() {
        this.project = window.activeProject;
        this.game = window.activeGame;
        this.options = optionFields(this.game);
        this.actionFields = bulkEditFields(this.game, this.options);
        initializeFields(this.fields, this.model);
        super.connectedCallback();
        this.addRow();
    }

    get form() { return this.querySelector('.bulk-form'); }
    get rows() { return this.querySelector('.bulk-rows'); }
    get review() { return this.querySelector('.bulk-review'); }
    get reviewHeading() { return this.review.querySelector('h2'); }
    get summary() { return this.review.querySelector('p'); }
    get results() { return this.review.querySelector('ul'); }
    get status() { return this.querySelector('.bulk-status'); }
    get primaryButton() { return this.querySelector('[data-click-action="primary"]'); }
    get backButton() { return this.querySelector('[data-click-action="back"]'); }
    get addButton() { return this.querySelector('[data-click-action="addRow"]'); }
    get closeButton() {
        return this.querySelector('.modal-actions [data-click-action="close"]');
    }

    renderBody() {
        return `
            <div class="bulk-form">
                <form-field field-id="scope"></form-field>
                <div class="bulk-rows"></div>
                <ltc-button size="small" variant="outline" color="success"
                    data-click-action="addRow">
                    ${L`Add action`}
                </ltc-button>
            </div>
            <section class="bulk-review" aria-labelledby="bulk-review-heading" hidden>
                <h2 id="bulk-review-heading" tabindex="-1">${L`Review changes`}</h2>
                <p role="status"></p>
                <ul></ul>
            </section>
            <p class="bulk-status" role="status"></p>
        `;
    }

    renderActions() {
        return `
            <ltc-button data-click-action="back" hidden>${L`Back`}</ltc-button>
            <ltc-button data-click-action="close">${L`Close`}</ltc-button>
            <ltc-button color="primary" data-click-action="primary">
                ${L`Preview changes`}
            </ltc-button>
        `;
    }

    get onClickHandlers() {
        return {
            ...super.onClickHandlers,
            addRow: () => this.addRow().focusAction(),
            back: () => this.back(),
            primary: () => this.run(() => this.preview ? this.apply() : this.prepare())
        };
    }

    bind() {
        super.bind();
        this.on('cm-remove-bulk-action', event => this.removeRow(event.target));
        this.on('cm-field-changed', () => {
            this.status.textContent = '';
        });
    }

    addRow() {
        const row = document.createElement('cm-bulk-action-row');
        row.fields = this.actionFields;
        row.options = this.options;
        this.rows.append(row);
        this.updateRemoveButtons();
        return row;
    }

    removeRow(row) {
        if (this.rows.childElementCount <= 1) return;
        row.remove();
        this.updateRemoveButtons();
        this.addButton.focus();
    }

    updateRemoveButtons() {
        const onlyRow = this.rows.childElementCount === 1;
        for (const row of this.rows.children) row.removeButton.hidden = onlyRow;
    }

    close() {
        if (!this.busy) super.close();
    }

    updateControls() {
        this.form.inert = this.busy;
        this.primaryButton.disabled = this.busy || this.preview?.length === 0;
        this.primaryButton.loading = this.busy;
        this.backButton.disabled = this.busy;
        this.closeButton.disabled = this.busy;
    }

    async run(action) {
        if (this.busy) return;
        this.busy = true;
        this.updateControls();
        try {
            await action();
        } catch (error) {
            log('state').error(error);
            this.back(false);
            this.status.textContent = L`Bulk edit failed. ${error.message}`;
        } finally {
            this.busy = false;
            this.updateControls();
        }
    }

    async plan() {
        await flushPendingCardEdits();
        if (window.activeProject !== this.project)
            throw new Error(L`The active project changed. Reopen Bulk Edit to continue.`);
        const cards = targetCards(this.project, this.model.scope);
        const edits = [...this.rows.children].map(row => row.edit);
        const changes = await planBulkEdit(cards, edits, this.project, this.game);
        return { cards, changes };
    }

    showPlan({ cards, changes }) {
        const affected = affectedCards(changes);
        const count = affected.length;
        this.preview = changes;
        this.form.hidden = true;
        this.review.hidden = false;
        this.backButton.hidden = false;
        setButtonLabel(this.primaryButton, L`Apply changes`);
        const list = document.createDocumentFragment();
        for (const card of affected) {
            const row = document.createElement('li');
            row.textContent = card.name;
            list.append(row);
        }
        this.results.replaceChildren(list);
        this.results.hidden = !count;
        this.status.textContent = '';
        this.summary.textContent = count
            ? L`${count} of ${cards.length} cards will change.`
            : L`No changes for the ${cards.length} cards in this scope.`;
        this.reviewHeading.focus();
    }

    back(focus = true) {
        this.preview = null;
        this.review.hidden = true;
        this.form.hidden = false;
        this.backButton.hidden = true;
        setButtonLabel(this.primaryButton, L`Preview changes`);
        this.status.textContent = '';
        this.updateControls();
        if (focus) this.primaryButton.focus();
    }

    async prepare() {
        const invalid = [...this.rows.children].find(row => row.validationMessage);
        if (invalid) {
            this.status.textContent = invalid.validationMessage;
            return;
        }
        this.status.textContent = L`Checking cards…`;
        this.showPlan(await this.plan());
    }

    async apply() {
        const plan = await this.plan();
        if (!matchesPreview(this.preview, plan.changes)) return this.showPlan(plan);
        const event = new CustomEvent('cm-cards-edited', { detail: plan });
        await history.execute(this.project, event);
        const result = L`Updated ${affectedCards(plan.changes).length} cards.`;
        const hint = L`Use Edit → Undo to revert this bulk edit.`;
        this.back(false);
        this.status.textContent = `${result} ${hint}`;
    }
}

registerModal(BulkEditModal);
