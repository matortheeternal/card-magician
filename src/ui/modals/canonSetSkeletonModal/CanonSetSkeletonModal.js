import { registerModal } from '../modalManager.js';
import { buildCanonSetColumns } from './canonSetColumns.js';

const L = localize('canon-set-skeleton-modal');
const report = createReporter({
    unit: 'CanonSetSkeletonModal',
    label: 'Canon Set Skeleton Modal'
});

function matchesQuery(set, query) {
    if (!query) return true;
    const needle = query.toLowerCase();
    return (set.name || '').toLowerCase().includes(needle)
        || (set.code || '').toLowerCase().includes(needle);
}

export default class CanonSetSkeletonModal extends Modal {
    static id = 'cm-canon-set-skeleton-modal';

    #sets = [];
    #query = '';
    #selectedSet = null;
    #busy = false;

    connectedCallback() {
        this.title = L`Generate skeleton from canon set`;
        super.connectedCallback();
        this.listView.columns = buildCanonSetColumns();
        void this.loadSets();
    }

    get searchInput() { return this.querySelector('.search-input'); }
    get listView() { return this.querySelector('cm-list-view'); }
    get emptyState() { return this.querySelector('.empty-state'); }
    get statusBar() { return this.querySelector('.status-bar'); }
    get applyButton() {
        return this.querySelector('[data-click-action="generateAndApply"]');
    }
    get libraryButton() {
        return this.querySelector('[data-click-action="generateToLibrary"]');
    }

    get onClickHandlers() {
        return {
            ...super.onClickHandlers,
            generateAndApply: () => this.runGenerate(true),
            generateToLibrary: () => this.runGenerate(false)
        };
    }

    bind() {
        super.bind();
        this.searchInput.addEventListener('input', event => {
            this.#query = event.target.value.trim();
            this.updateRows();
        });
        this.listView.addEventListener('row-selected', event => {
            this.#selectedSet = event.detail.row?.original ?? null;
            this.updateButtons();
        });
    }

    async loadSets() {
        this.showMessage(L`Loading canon sets…`);
        try {
            this.#sets = await activeGame.skeletonGenerator.listSources();
            this.updateRows();
            this.searchInput.focus();
        } catch (error) {
            report('loadSets', error);
            this.showMessage(L`Could not load canon sets from Scryfall.`);
        }
    }

    showMessage(text) {
        this.listView.hidden = true;
        this.emptyState.hidden = false;
        this.emptyState.textContent = text;
        this.statusBar.textContent = '';
        this.#selectedSet = null;
        this.updateButtons();
    }

    updateRows() {
        const filtered = this.#sets.filter(set => matchesQuery(set, this.#query));
        if (!filtered.length) {
            this.showMessage(L`No canon sets match your search.`);
            return;
        }
        this.emptyState.hidden = true;
        this.listView.hidden = false;
        this.listView.rows = filtered;
        this.#selectedSet = this.listView.activeRow?.original ?? null;
        this.statusBar.textContent = this.#query
            ? L`Showing ${filtered.length} / ${this.#sets.length} sets`
            : L`${this.#sets.length} sets`;
        this.updateButtons();
    }

    updateButtons() {
        const disabled = this.#busy || !this.#selectedSet;
        this.applyButton.disabled = disabled;
        this.libraryButton.disabled = disabled;
    }

    async runGenerate(applyToProject) {
        if (this.#busy || !this.#selectedSet) return;
        this.#busy = true;
        const button = applyToProject ? this.applyButton : this.libraryButton;
        button.loading = true;
        this.updateButtons();
        try {
            await this.data.onGenerate(this.#selectedSet, applyToProject);
            this.close();
        } finally {
            this.#busy = false;
            button.loading = false;
            if (this.isConnected) this.updateButtons();
        }
    }

    renderBody() {
        return (
            `<ltc-input
                class="search-input"
                autocomplete="off"
                placeholder="${L`Search canon sets by name or code`}"
                clearable
            ></ltc-input>
            <div class="table-region">
                <cm-list-view hidden></cm-list-view>
                <div class="empty-state text-muted"></div>
            </div>
            <div class="status-bar text-muted"></div>`
        );
    }

    renderActions() {
        return (
            `<ltc-button
                color="primary"
                data-click-action="generateAndApply"
                disabled
            >${L`Generate & Apply`}</ltc-button>
            <ltc-button
                variant="outline"
                data-click-action="generateToLibrary"
                disabled
            >${L`Save to library`}</ltc-button>
            <ltc-button data-click-action="close">${L`Cancel`}</ltc-button>`
        );
    }
}

registerModal(CanonSetSkeletonModal);
