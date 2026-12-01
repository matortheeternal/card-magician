import ExtensionChangesModal from '../extensionChangesModal/ExtensionChangesModal.js';
import ExtensionUpdateChange from './ExtensionUpdateChange.js';
import { openModal, registerModal } from '../modalManager.js';
import { registerAction } from '../../systems/actionSystem.js';
import {
    applyInstallation, findExtensionUpdates, planUpdates
} from '../../../domain/extensions/extensionService.js';

const L = localize('update-extensions-modal');

export default class UpdateExtensionsModal extends ExtensionChangesModal {
    static id = 'cm-update-extensions-modal';
    title = L`Update Extensions`;

    createChanges() {
        return this.model.updates.map(update => new ExtensionUpdateChange(update));
    }

    get listLabel() {
        return L`Available extension updates`;
    }

    get emptyMessage() {
        return L`All extensions are up to date.`;
    }

    get applyLabel() {
        return L`Update`;
    }

    get cancelLabel() {
        return L`Later`;
    }

    selectionLabel(count) {
        return L`Update selected (${count})`;
    }

    countUpdates(matches) {
        return this.model.updates.filter(matches).length;
    }

    updateSummary() {
        if (!this.summary) return;
        const required = this.countUpdates(update => update.isDependency);
        const keptBack = this.countUpdates(update => update.isBlocked);
        this.summary.innerHTML = (
            `<strong>${L`Selected to update: ${this.selectedChanges.length}`}</strong>
            <small>${L`Required: ${required}`} · ${L`Kept back: ${keptBack}`}</small>`
        );
    }

    renderHeader() {
        return `<div class="summary-counts" aria-live="polite"></div>`;
    }

    async applyChanges(changes) {
        const { installed, catalog } = this.model;
        const rows = changes.map(change => change.update.row);
        const updates = await planUpdates(rows, installed, catalog);
        try {
            await applyInstallation(updates.filter(update => !update.isBlocked));
            return [];
        } catch (error) {
            log('fs').error('Failed to update extensions', error);
            return [error];
        }
    }
}

registerModal(UpdateExtensionsModal);

export async function reviewExtensionUpdates() {
    try {
        openModal(UpdateExtensionsModal.id, await findExtensionUpdates());
    } catch (error) {
        log('fs').error('Failed to check for extension updates', error);
        await dialog.alert(L`Extension updates could not be checked. ${error.message}`);
    }
}

registerAction('review-extension-updates', reviewExtensionUpdates);
