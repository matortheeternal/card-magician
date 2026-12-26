import Modal from '../Modal.js';
import platform from '../../../shared/platformAdapter.js';
import { flushBeforeExit } from '../../../lifecycle.js';
import { showLoading, showLoadingError } from '../../systems/loadingService.js';
import '../../components/extensionChangeList/ExtensionChangeList.js';

const L = localize('extension-changes-modal');

export default class ExtensionChangesModal extends Modal {
    applying = false;
    #changes;

    connectedCallback() {
        this.classList.add('extension-changes-modal');
        super.connectedCallback();
    }

    bind() {
        super.bind();
        this.on('extension-changes-selected', () => this.updateSelection());
        if (this.changeList) this.changeList.changes = this.changes;
        this.updateSelection();
    }

    get onClickHandlers() {
        return {
            ...super.onClickHandlers,
            apply: () => this.apply()
        };
    }

    get changes() {
        this.#changes ??= this.createChanges();
        return this.#changes;
    }

    createChanges() {
        return [];
    }

    get changeList() {
        return this.querySelector('cm-extension-change-list');
    }

    get applyButton() {
        return this.querySelector('[data-click-action="apply"]');
    }

    get summary() {
        return this.querySelector('.summary-counts');
    }

    get selectedChanges() {
        return this.changeList?.selected ?? [];
    }

    get listLabel() {
        return L`Extensions`;
    }

    get emptyMessage() {
        return L`There are no extensions to show.`;
    }

    get applyLabel() {
        return L`Apply`;
    }

    get cancelLabel() {
        return L`Cancel`;
    }

    selectionLabel(count) {
        return L`Apply selected (${count})`;
    }

    updateSelection() {
        const count = this.selectedChanges.length;
        const body = this.applyButton
            .querySelector(':scope > button > [data-slot="body"]')
            ?? this.applyButton;
        body.textContent = this.selectionLabel(count);
        this.applyButton.disabled = this.applying || !count;
        this.updateSummary();
    }

    updateSummary() {}

    renderHeader() {
        return '';
    }

    renderBody() {
        if (!this.changes.length) return `<p>${this.emptyMessage}</p>`;
        return (
            `<header class="extension-summary">${this.renderHeader()}</header>
            <cm-extension-change-list tabindex="0" role="region"
                aria-label="${this.listLabel}">
            </cm-extension-change-list>`
        );
    }

    renderActions() {
        return (
            `<ltc-button data-click-action="apply" color="primary">
                ${this.applyLabel}
            </ltc-button>
            <ltc-button data-click-action="close">${this.cancelLabel}</ltc-button>`
        );
    }

    close() {
        if (this.applying) return;
        super.close();
    }

    async applyChanges() {
        throw new Error('Not implemented.');
    }

    async apply() {
        if (this.applying) return;
        const changes = this.selectedChanges;
        if (!changes.length) return;
        this.applying = true;
        showLoading();
        try {
            const failures = await this.applyChanges(changes);
            if (failures.length) return showLoadingError();
            await flushBeforeExit();
            platform.reloadApp();
        } catch (error) {
            log('fs').error('Unable to finish extension changes and reload', error);
            showLoadingError();
        }
    }
}
