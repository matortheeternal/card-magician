import { registerModal } from '../modalManager.js';
import platform from '../../../shared/platformAdapter.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';

const L = localize('version-control');

function formatDate(iso) {
    if (!iso) return '';
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
}

export default class VcHistoryModal extends Modal {
    static id = 'cm-vc-history-modal';
    title = L`Checkpoint History`;
    entries = [];
    loaded = false;

    connectedCallback() {
        super.connectedCallback();
        void this.loadHistory();
    }

    get onClickHandlers() {
        return {
            ...super.onClickHandlers,
            restore: target => this.restoreCommit(target.dataset.hash)
        };
    }

    async loadHistory() {
        try {
            this.entries = await platform.gitHistory(this.data.folderPath, 40);
        } catch (error) {
            await dialog.alert(error.message);
        }
        this.loaded = true;
        this.render();
    }

    async restoreCommit(hash) {
        if (!hash) return;
        const prompt = L`Restore project files to this checkpoint? `
            + L`Unsaved working changes will be overwritten.`;
        const confirmed = await dialog.confirm(prompt);
        if (!confirmed) return;
        try {
            await platform.gitRestoreCheckpoint(this.data.folderPath, hash);
            toast.success(L`Project files restored. Reopen the project to reload cards.`);
            await this.data.onRestored?.();
            this.close();
        } catch (error) {
            await dialog.alert(error.message);
        }
    }

    renderRow(entry) {
        const meta = [
            escapeHTML(entry.shortHash),
            escapeHTML(entry.author),
            escapeHTML(formatDate(entry.date))
        ].join(' · ');
        return `<div class="vc-history-row"
            style="display:flex;justify-content:space-between;align-items:center;
            gap:1rem;padding:0.5rem 0;
            border-bottom:1px solid var(--ltc-color-neutral-200)">
            <div>
                <strong>${escapeHTML(entry.message)}</strong>
                <div><small class="text-muted">${meta}</small></div>
            </div>
            <ltc-button size="small" variant="outline" color="warning"
                data-click-action="restore" data-hash="${esc(entry.hash)}">
                ${L`Restore`}
            </ltc-button>
        </div>`;
    }

    renderBody() {
        if (!this.loaded) return `<p class="text-muted">${L`Loading history...`}</p>`;
        if (!this.entries.length)
            return `<p class="text-muted">${L`No checkpoints saved yet.`}</p>`;
        const rows = this.entries.map(entry => this.renderRow(entry)).join('');
        return `<div class="vc-history-list">${rows}</div>`;
    }

    renderActions() {
        return `<ltc-button data-click-action="close">${L`Close`}</ltc-button>`;
    }
}

registerModal(VcHistoryModal);
