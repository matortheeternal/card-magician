import ReactiveComponent from '../ReactiveComponent.js';
import platform from '../../../shared/platformAdapter.js';
import { esc } from '../../../shared/htmlUtils.js';
import { artLibrary } from '../../../domain/artLibrary/ArtLibrary.js';
import {
    ALL_FOLDERS_TERM, parseArtQuery, toggleQueryTerm
} from '../../../domain/artLibrary/artQuery.js';
import { countArtUsage, findArtUsage } from '../../../domain/artLibrary/artUsage.js';
import { getArtSorts } from './artSorts.js';
import { imageCountLabel } from './imageCountLabel.js';
import '../artGrid/ArtGrid.js';
import '../artThumbnailSize/ArtThumbnailSize.js';
import '../artInboxBar/ArtInboxBar.js';

const L = localize('art-browser');
const report = createReporter({ unit: 'ArtBrowser' });
const SEARCH_DELAY = 150;

function renderSortOption({ id, label }) {
    return `<ltc-option value="${id}">${label}</ltc-option>`;
}

function addRootErrorMessage(error) {
    if (error.code !== 'ROOT_OVERLAPS')
        return L`Could not add the folder: ${error.message}`;
    return L`This folder overlaps the art library folder ${error.root.path}.`;
}

export default class ArtBrowser extends ReactiveComponent {
    scope = [];
    shown = [];
    matchCount = 0;
    query = parseArtQuery('');
    usage = new Map();
    #opening = null;
    #usageRequest = 0;

    get grid() { return this.querySelector('cm-art-grid'); }
    get inboxBar() { return this.querySelector('cm-art-inbox-bar'); }
    get searchInput() { return this.querySelector('.art-search'); }
    get sortSelect() { return this.querySelector('.art-sort'); }
    get emptyState() { return this.querySelector('.art-empty'); }
    get emptyMessage() { return this.emptyState.querySelector('p'); }
    get addFolderButton() { return this.querySelector('.art-add-folder'); }
    get searchAllButton() { return this.querySelector('.art-search-all'); }
    get statusText() { return this.querySelector('.art-status'); }
    get progressText() { return this.querySelector('.art-progress'); }
    get loader() { return this.querySelector('.art-loading'); }
    get selection() { return this.grid.selection; }

    connectedCallback() {
        this.setAttribute('role', 'region');
        this.setAttribute('aria-label', L`Art library`);
        this.render();
        this.bind();
    }

    render() {
        const searchHint = L`Search art, or t:tag a:artist is:untagged`;
        this.innerHTML = `
            <header>
                <ltc-input class="art-search" type="search" size="small" clearable
                    placeholder="${esc(searchHint)}">
                    <ltc-icon name="search" data-slot="prefix"></ltc-icon>
                </ltc-input>
                <ltc-select class="art-sort" size="small" value="added"
                    label="${esc(L`Sort by`)}" label-position="start">
                    ${getArtSorts().map(renderSortOption).join('')}
                </ltc-select>
            </header>
            <cm-art-inbox-bar hidden></cm-art-inbox-bar>
            <ltc-icon library="core" name="spinner" class="art-loading" hidden></ltc-icon>
            <div class="art-empty" hidden>
                <p class="text-muted"></p>
                <ltc-button class="art-add-folder" size="small" color="primary"
                    data-click-action="addRoot">${L`Add folder`}</ltc-button>
                <ltc-button class="art-search-all" size="small"
                    data-click-action="searchAll">${L`Search all folders`}</ltc-button>
            </div>
            <cm-art-grid></cm-art-grid>
            <footer class="status-bar">
                <span class="art-status"></span>
                <span class="art-progress"></span>
                <cm-art-thumbnail-size></cm-art-thumbnail-size>
            </footer>`;
    }

    bind() {
        const search = (() => this.refresh()).debounce(SEARCH_DELAY);
        this.handleEvents('click', {
            addRoot: () => this.addRoot(),
            searchAll: () => this.toggleQueryTerm(ALL_FOLDERS_TERM)
        });
        this.searchInput.addEventListener('input', search);
        this.searchInput.addEventListener('ltc-clear', () => this.refresh());
        this.sortSelect.addEventListener('change', () => this.refresh());
        this.on('cm-art-selection-change', () => {
            this.updateStatus();
            this.inboxBar.showAssets(this.shown, this.selection);
        });
        this.on('cm-art-thumbnail-missing', ({ detail }) => {
            artLibrary.reindex(detail.asset);
        });
    }

    async activate() {
        this.#opening ??= this.open();
        if (!await this.#opening) return;
        this.usage = countArtUsage(activeProject.cards);
        this.refresh();
        void this.updateUsage();
        await artLibrary.scanAll();
    }

    async open() {
        this.loader.hidden = false;
        try {
            await artLibrary.open();
        } catch (error) {
            report('open', error);
            this.showEmptyState(L`The art library could not be loaded.`);
            return false;
        } finally {
            this.loader.hidden = true;
        }
        this.watch('library', artLibrary, ['assets', 'roots'], () => this.update());
        const { indexer } = artLibrary;
        this.watch('indexer', indexer, 'progress', () => this.updateProgress());
        return true;
    }

    get sort() {
        const sorts = getArtSorts();
        return sorts.find(option => option.id === this.sortSelect.value) ?? sorts[0];
    }

    setQuery(query) {
        this.searchInput.value = query;
        this.refresh();
    }

    toggleQueryTerm(term) {
        this.setQuery(toggleQueryTerm(this.searchInput.value, term));
    }

    async updateUsage() {
        const request = ++this.#usageRequest;
        const usage = await findArtUsage(activeProject.cards, artLibrary.assets);
        if (request !== this.#usageRequest) return;
        this.usage = usage;
        this.update();
    }

    update() {
        this.refresh(new Set(this.shown));
    }

    refresh(kept = new Set()) {
        const query = parseArtQuery(this.searchInput.value, { usage: this.usage });
        this.query = query;
        this.scope = query.choosesFolder
            ? artLibrary.assets
            : artLibrary.assetsFor(activeProject);
        const unmatched = new Set(this.scope.filter(asset => {
            return kept.has(asset) && !query.matches(asset);
        }));
        this.shown = this.scope
            .filter(asset => unmatched.has(asset) || query.matches(asset))
            .sort(this.sort.compare);
        this.matchCount = this.shown.length - unmatched.size;
        this.grid.show(this.shown, unmatched);
        this.updateInboxBar();
        this.updateEmptyState();
        this.updateStatus();
        this.emit('cm-art-browser-refresh', {
            selection: this.selection, usage: this.usage
        });
    }

    updateInboxBar() {
        this.inboxBar.hidden = !this.query.selectsInbox;
        const targets = artLibrary.moveTargetsFor(activeProject);
        this.inboxBar.showTargets(targets, artLibrary.primaryRootOf(activeProject));
        this.inboxBar.showAssets(this.shown, this.selection);
    }

    updateEmptyState() {
        if (!artLibrary.roots.length) {
            const message = L`Add a folder of images to start your art library.`;
            return this.showEmptyState(message, this.addFolderButton);
        }
        if (!this.shown.length) return this.showNoMatches();
        this.emptyState.hidden = true;
        this.grid.hidden = false;
    }

    showNoMatches() {
        if (this.query.selectsInbox)
            return this.showEmptyState(L`No images are waiting in the inbox.`);
        if (this.scope.length === artLibrary.assets.length)
            return this.showEmptyState(L`No images match this search.`);
        const { name } = artLibrary.primaryRootOf(activeProject);
        const message = L`No images in ${name} match this search.`;
        this.showEmptyState(message, this.searchAllButton);
    }

    showEmptyState(message, action = null) {
        this.emptyMessage.textContent = message;
        for (const button of [this.addFolderButton, this.searchAllButton])
            button.hidden = button !== action;
        this.emptyState.hidden = false;
        this.grid.hidden = true;
    }

    updateStatus() {
        const total = this.scope.length;
        const { length } = this.selection;
        const parts = [L`Showing ${this.matchCount} / ${imageCountLabel(total)}`];
        const unmatched = this.shown.length - this.matchCount;
        if (unmatched) parts.push(L`${unmatched} no longer match`);
        if (length) parts.push(L`${length} selected`);
        this.statusText.textContent = parts.join(' · ');
    }

    updateProgress() {
        const { pending, completed, total } = artLibrary.indexer;
        this.progressText.textContent = pending
            ? L`Indexing ${completed} / ${imageCountLabel(total)}`
            : '';
        this.grid.refreshThumbnails();
        if (!pending) void this.updateUsage();
    }

    async addRoot() {
        const path = await platform.openFolderDialog(L`Add art folder`);
        if (!path) return;
        try {
            await artLibrary.addRoot(path);
        } catch (error) {
            await dialog.alert(addRootErrorMessage(error));
        }
    }
}

customElements.define('cm-art-browser', ArtBrowser);
