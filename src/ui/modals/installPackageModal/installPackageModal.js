import ExtensionChangesModal from '../extensionChangesModal/ExtensionChangesModal.js';
import PackageExtensionChange from './PackageExtensionChange.js';
import { registerModal } from '../modalManager.js';
import { installExtensions } from '../../../domain/extensions/extensionManager.js';
import { renderExtensionSummary } from './extensionSummary.js';

const L = localize('install-package-modal');

export default class InstallPackageModal extends ExtensionChangesModal {
    static id = 'cm-install-package-modal';
    title = L`Install Extensions`;
    hideUnavailable = false;

    bind() {
        super.bind();
        this.availabilityFilter?.addEventListener('sl-change', () => {
            this.updateAvailabilityFilter();
        });
        this.updateAvailabilityFilter();
    }

    createChanges() {
        return this.model.extensions.map(extension => {
            return new PackageExtensionChange(extension);
        });
    }

    get summary() {
        return this.querySelector('.summary-counts');
    }

    get availabilityFilter() {
        return this.querySelector('[data-hide-unavailable]');
    }

    updateAvailabilityFilter() {
        this.hideUnavailable = this.availabilityFilter?.checked ?? false;
        if (this.changeList) this.changeList.hideUnavailable = this.hideUnavailable;
    }

    get listLabel() {
        return L`Extensions available in this package`;
    }

    get emptyMessage() {
        return L`This package contains no extensions.`;
    }

    get applyLabel() {
        return L`Install`;
    }

    selectionLabel(count) {
        return L`Install selected (${count})`;
    }

    updateSummary() {
        if (!this.summary) return;
        this.summary.innerHTML = renderExtensionSummary(
            this.model.extensions, this.selectedChanges.length
        );
    }

    renderHeader() {
        return (
            `<div class="summary-counts" aria-live="polite"></div>
            <sl-checkbox data-hide-unavailable
                ${this.hideUnavailable ? 'checked' : ''}>
                ${L`Hide unavailable`}
            </sl-checkbox>`
        );
    }

    applyChanges(changes) {
        return installExtensions(changes.map(change => change.extension));
    }
}

registerModal(InstallPackageModal);
