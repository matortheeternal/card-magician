import ReactiveComponent from '../ReactiveComponent.js';
import platform from '../../../shared/platformAdapter.js';
import { esc } from '../../../shared/htmlUtils.js';
import { artLibrary } from '../../../domain/artLibrary/ArtLibrary.js';
import { parseArtQuery } from '../../../domain/artLibrary/artQuery.js';
import { getArtSorts } from './artSorts.js';
import '../artSidebar/ArtSidebar.js';
import '../artGrid/ArtGrid.js';
import '../artDetails/ArtDetails.js';

const L = localize('art-workspace');
const report = createReporter({ unit: 'ArtWorkspace' });
const SEARCH_DELAY = 150;

function renderSortOption({ id, label }) {
    return `<sl-option value="${id}">${label}</sl-option>`;
}

function addRootErrorMessage(error) {
    if (error.code !== 'ROOT_OVERLAPS')
        return L`Could not add the folder: ${error.message}`;
    return L`This folder overlaps the art library folder ${error.root.path}.`;
}

function imageCountLabel(count) {
    return count === 1 ? L`1 image` : L`${count} images`;
}

export default class ArtWorkspace extends ReactiveComponent {
    selection = [];
    shown = [];
    #opening = null;

    get sidebar() { return this.querySelector('cm-art-sidebar'); }
    get grid() { return this.querySelector('cm-art-grid'); }
    get details() { return this.querySelector('cm-art-details'); }
    get searchInput() { return this.querySelector('.art-search'); }
    get sortSelect() { return this.querySelector('.art-sort'); }
    get sizeRange() { return this.querySelector('.art-size'); }
    get emptyState() { return this.querySelector('.art-empty'); }
    get emptyMessage() { return this.emptyState.querySelector('p'); }
    get addFolderButton() { return this.emptyState.querySelector('sl-button'); }
    get statusText() { return this.querySelector('.art-status'); }
    get progressText() { return this.querySelector('.art-progress'); }
    get loader() { return this.querySelector('.art-loading'); }

    connectedCallback() {
        this.render();
        this.bind();
    }

    render() {
        const rescanLabel = L`Rescan folders`;
        const searchHint = L`Search art, or t:tag a:artist is:untagged`;
        this.innerHTML = `
            <cm-art-sidebar></cm-art-sidebar>
            <section class="art-browser" aria-label="${esc(L`Art library`)}">
                <header>
                    <sl-input class="art-search" type="search" size="small" clearable
                        placeholder="${esc(searchHint)}">
                        <sl-icon name="search" slot="prefix"></sl-icon>
                    </sl-input>
                    <sl-select class="art-sort" size="small" value="added"
                        aria-label="${esc(L`Sort`)}">
                        ${getArtSorts().map(renderSortOption).join('')}
                    </sl-select>
                    <sl-range class="art-size" min="96" max="320" step="16" value="160"
                        label="${esc(L`Thumbnail size`)}" tooltip="none"></sl-range>
                    <sl-tooltip content="${esc(rescanLabel)}">
                        <sl-icon-button name="arrow-clockwise" label="${esc(rescanLabel)}"
                            data-click-action="rescan"></sl-icon-button>
                    </sl-tooltip>
                </header>
                <sl-spinner class="art-loading" hidden></sl-spinner>
                <div class="art-empty" hidden>
                    <p class="text-muted"></p>
                    <sl-button size="small" variant="primary" data-click-action="addRoot">
                        ${L`Add folder`}
                    </sl-button>
                </div>
                <cm-art-grid></cm-art-grid>
                <footer class="status-bar">
                    <span class="art-status"></span>
                    <span class="art-progress"></span>
                </footer>
            </section>
            <cm-art-details></cm-art-details>`;
    }

    bind() {
        this.bindToolbar();
        this.bindLibraryEvents();
        this.bindSelectionEvents();
    }

    bindToolbar() {
        const search = (() => this.refresh()).debounce(SEARCH_DELAY);
        this.handleEvents('click', {
            addRoot: () => this.addRoot(),
            rescan: () => artLibrary.scanAll()
        });
        this.searchInput.addEventListener('sl-input', search);
        this.searchInput.addEventListener('sl-clear', () => this.refresh());
        this.sortSelect.addEventListener('sl-change', () => this.refresh());
        this.sizeRange.addEventListener('sl-input', () => this.resizeTiles());
    }

    bindLibraryEvents() {
        this.on('cm-art-query', ({ detail }) => this.setQuery(detail.query));
        this.on('cm-art-add-root', () => this.addRoot());
        this.on('cm-art-open-root', ({ detail }) => this.openRoot(detail.rootId));
        this.on('cm-art-remove-root', ({ detail }) => this.removeRoot(detail.rootId));
        this.on('cm-art-thumbnail-missing', ({ detail }) => {
            artLibrary.reindex(detail.asset);
        });
    }

    bindSelectionEvents() {
        this.on('cm-art-selection-change', ({ detail }) => this.select(detail.assets));
        this.on('cm-art-open', ({ detail }) => this.openFile(detail.asset.filePath()));
        this.on('cm-art-show-folder', ({ detail }) => this.showFolder(detail.asset));
        this.on('cm-art-tag-add', ({ detail }) => {
            artLibrary.addTag(this.selection, detail.tag);
        });
        this.on('cm-art-tag-remove', ({ detail }) => {
            artLibrary.removeTag(this.selection, detail.tag);
        });
        this.on('cm-art-metadata-change', ({ detail }) => {
            artLibrary.setMetadata(this.selection, detail.field, detail.value);
        });
        this.on('cm-art-ignore', () => this.ignoreSelection());
        this.on('cm-art-ignore-folder', () => this.ignoreFolder());
        this.on('cm-art-trash', () => this.trashSelection());
    }

    activate() {
        this.#opening ??= this.open();
        void this.#opening.then(() => artLibrary.scanAll());
    }

    async open() {
        this.loader.hidden = false;
        try {
            await artLibrary.open();
        } catch (error) {
            report('open', error);
            this.showEmptyState(L`The art library could not be loaded.`, false);
            return;
        } finally {
            this.loader.hidden = true;
        }
        this.watch('library', artLibrary, ['assets', 'roots'], () => this.refresh());
        const { indexer } = artLibrary;
        this.watch('indexer', indexer, 'progress', () => this.updateProgress());
        this.refresh();
    }

    get sort() {
        const sorts = getArtSorts();
        return sorts.find(option => option.id === this.sortSelect.value) ?? sorts[0];
    }

    setQuery(query) {
        this.searchInput.value = query;
        this.refresh();
    }

    refresh() {
        const query = parseArtQuery(this.searchInput.value);
        this.shown = artLibrary.assets.filter(query.matches).sort(this.sort.compare);
        this.sidebar.update(artLibrary);
        this.grid.show(this.shown);
        this.select(this.grid.selection);
        this.updateEmptyState();
    }

    select(assets) {
        this.selection = assets;
        this.details.show(assets, artLibrary.tagCounts.map(([tag]) => tag));
        this.updateStatus();
    }

    updateEmptyState() {
        if (!artLibrary.roots.length) {
            const message = L`Add a folder of images to start your art library.`;
            return this.showEmptyState(message);
        }
        if (!this.shown.length)
            return this.showEmptyState(L`No images match this search.`, false);
        this.emptyState.hidden = true;
        this.grid.hidden = false;
    }

    showEmptyState(message, canAddFolder = true) {
        this.emptyMessage.textContent = message;
        this.addFolderButton.hidden = !canAddFolder;
        this.emptyState.hidden = false;
        this.grid.hidden = true;
    }

    updateStatus() {
        const total = artLibrary.assets.length;
        const parts = [L`Showing ${this.shown.length} / ${imageCountLabel(total)}`];
        if (this.selection.length) parts.push(L`${this.selection.length} selected`);
        this.statusText.textContent = parts.join(' · ');
    }

    updateProgress() {
        const { pending, completed, total } = artLibrary.indexer;
        this.progressText.textContent = pending
            ? L`Indexing ${completed} / ${imageCountLabel(total)}`
            : '';
        this.grid.refreshThumbnails();
    }

    resizeTiles() {
        this.style.setProperty('--art-tile-size', `${this.sizeRange.value}px`);
    }

    findRoot(rootId) {
        return artLibrary.roots.find(root => root.id === rootId);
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

    async removeRoot(rootId) {
        const root = this.findRoot(rootId);
        const message = [
            L`Remove ${root.name} from the art library?`,
            L`Its images stay on disk, but their tags and credits are forgotten.`
        ].join(' ');
        const confirmed = await dialog.confirm(message, {
            title: L`Remove folder`, confirmLabel: L`Remove`
        });
        if (!confirmed) return;
        await artLibrary.removeRoot(root);
    }

    openRoot(rootId) {
        return this.openFile(this.findRoot(rootId).path);
    }

    async showFolder(asset) {
        await this.openFile(asset.root.filePath(asset.folder));
    }

    async openFile(pathPromise) {
        try {
            await platform.sysopen(await pathPromise);
        } catch (error) {
            toast.warning(L`Could not open: ${error.message}`);
        }
    }

    ignoreSelection() {
        const count = this.selection.length;
        artLibrary.ignore(this.selection);
        toast.info(L`Ignoring ${imageCountLabel(count)}. Ignored files stay on disk.`);
    }

    ignoreFolder() {
        const [asset] = this.selection;
        artLibrary.ignoreFolder(asset.root, asset.folder);
        toast.info(L`Ignoring the folder ${asset.folder}.`);
    }

    async trashSelection() {
        const assets = this.selection;
        const confirmed = await dialog.confirm(
            L`Move ${imageCountLabel(assets.length)} to the trash?`,
            { title: L`Move to trash`, confirmLabel: L`Move to trash` }
        );
        if (!confirmed) return;
        const { trashed, failed } = await artLibrary.trash(assets);
        if (failed)
            toast.warning(L`${imageCountLabel(failed)} could not be moved to the trash.`);
        if (trashed.length)
            toast.success(L`Moved ${imageCountLabel(trashed.length)} to the trash.`);
    }
}

customElements.define('cm-art-workspace', ArtWorkspace);
