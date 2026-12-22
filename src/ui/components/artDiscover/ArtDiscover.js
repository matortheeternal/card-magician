import ReactiveComponent from '../ReactiveComponent.js';
import platform from '../../../shared/platformAdapter.js';
import { esc } from '../../../shared/htmlUtils.js';
import { artLibrary } from '../../../domain/artLibrary/ArtLibrary.js';
import { sourceUrlKey } from '../../../domain/artLibrary/sourceUrlKey.js';
import { getArtSource } from '../../../domain/artSources/artSources.js';
import {
    artSourcePreferences
} from '../../../domain/artSources/artSourcePreferences.js';
import { createDiscoverTilePresenter } from './discoverTilePresenter.js';
import '../artGrid/ArtGrid.js';
import '../artDiscoverFilters/ArtDiscoverFilters.js';
import '../artResultDetails/ArtResultDetails.js';

const L = localize('art-discover');
const PAGE_SIZE = 60;

function hiddenTotal(hidden) {
    return Object.values(hidden).reduce((total, count) => total + count, 0);
}

export default class ArtDiscover extends ReactiveComponent {
    results = [];
    total = 0;
    hiddenCounts = {};
    #request = 0;
    #libraryKeys = new Set();
    #activated = false;

    get filters() { return this.querySelector('cm-art-discover-filters'); }
    get grid() { return this.querySelector('cm-art-grid'); }
    get details() { return this.querySelector('cm-art-result-details'); }
    get searchInput() { return this.querySelector('.art-search'); }
    get emptyState() { return this.querySelector('.art-empty'); }
    get emptyMessage() { return this.emptyState.querySelector('p'); }
    get settingsButton() { return this.emptyState.querySelector('sl-button'); }
    get loader() { return this.querySelector('.art-loading'); }
    get statusText() { return this.querySelector('.art-status'); }
    get moreButton() { return this.querySelector('[data-click-action="loadMore"]'); }
    get query() { return this.searchInput.value.trim(); }

    connectedCallback() {
        this.render();
        this.bind();
        this.grid.presenter = createDiscoverTilePresenter(
            result => this.isInLibrary(result), L`In library`
        );
        this.showEmptyState(L`Search aether-index for art to use in your cards.`);
    }

    render() {
        const searchHint = L`Search art, or a:artist s:set like a card name`;
        this.innerHTML = `
            <cm-art-discover-filters></cm-art-discover-filters>
            <section class="art-results" aria-label="${esc(L`Discover art`)}">
                <header>
                    <sl-input class="art-search" type="search" size="small" clearable
                        placeholder="${esc(searchHint)}">
                        <sl-icon name="search" slot="prefix"></sl-icon>
                    </sl-input>
                    <sl-button size="small" variant="primary" data-click-action="search">
                        ${L`Search`}
                    </sl-button>
                </header>
                <sl-spinner class="art-loading" hidden></sl-spinner>
                <div class="art-empty" hidden>
                    <p class="text-muted"></p>
                    <sl-button size="small" data-click-action="openSettings">
                        ${L`Art library settings`}
                    </sl-button>
                </div>
                <cm-art-grid hidden></cm-art-grid>
                <footer class="status-bar">
                    <span class="art-status"></span>
                    <sl-button size="small" variant="text" data-click-action="loadMore"
                        hidden>${L`Load more`}</sl-button>
                </footer>
            </section>
            <cm-art-result-details></cm-art-result-details>`;
    }

    bind() {
        this.handleEvents('click', {
            search: () => this.search(),
            loadMore: () => this.loadMore(),
            openSettings: () => this.openSettings()
        });
        this.searchInput.addEventListener('keydown', event => {
            if (event.key === 'Enter') void this.search();
        });
        this.on('cm-art-exclude-change', () => this.search());
        this.on('cm-art-discover-query', ({ detail }) => this.setQuery(detail.query));
        this.on('cm-art-selection-change', ({ detail }) => this.select(detail.assets));
        this.on('cm-art-open', ({ detail }) => this.openSource(detail.asset));
    }

    async activate() {
        if (this.#activated) return;
        this.#activated = true;
        await artLibrary.open();
        this.watch('library', artLibrary, 'assets', () => this.refreshLibraryMatches());
        this.watch('endpoint', artSourcePreferences, 'aetherIndexUrl', () => {
            if (this.query) void this.search();
        });
        this.refreshLibraryMatches();
        this.searchInput.focus();
    }

    isInLibrary(result) {
        return this.#libraryKeys.has(sourceUrlKey(result.url));
    }

    refreshLibraryMatches() {
        this.#libraryKeys = artLibrary.sourceUrlKeys;
        this.grid.show(this.results);
        this.select(this.grid.selection);
    }

    setQuery(query) {
        this.searchInput.value = query;
        return this.search();
    }

    search() {
        this.results = [];
        if (!this.query) {
            this.showEmptyState(L`Search aether-index for art to use in your cards.`);
            return;
        }
        return this.fetchPage(0);
    }

    loadMore() {
        return this.fetchPage(this.results.length);
    }

    async fetchPage(offset) {
        const request = ++this.#request;
        this.loader.hidden = false;
        try {
            const page = await this.requestPage(offset);
            if (request === this.#request) this.showPage(page);
        } catch (error) {
            if (request === this.#request) await this.showError(error);
        } finally {
            if (request === this.#request) this.loader.hidden = true;
        }
    }

    async requestPage(offset) {
        const source = await getArtSource();
        return source.search({
            query: this.query, offset, limit: PAGE_SIZE, exclude: this.filters.exclude
        });
    }

    showPage({ results, total, hidden }) {
        this.results = [...this.results, ...results];
        this.total = total;
        this.hiddenCounts = hidden;
        this.filters.update(hidden);
        this.grid.show(this.results);
        this.updateStatus();
        if (!this.results.length)
            return this.showEmptyState(L`No art matches this search.`);
        this.emptyState.hidden = true;
        this.grid.hidden = false;
    }

    async showError(error) {
        log('art-library').warn('aether-index search failed', error);
        await artSourcePreferences.ready();
        const url = artSourcePreferences.aetherIndexUrl;
        const message = L`aether-index could not be reached at ${url}: ${error.message}`;
        this.showEmptyState(message, true);
    }

    showEmptyState(message, canOpenSettings = false) {
        this.emptyMessage.textContent = message;
        this.settingsButton.hidden = !canOpenSettings;
        this.emptyState.hidden = false;
        this.grid.hidden = true;
        this.updateStatus();
    }

    updateStatus() {
        const hidden = hiddenTotal(this.hiddenCounts);
        const parts = this.results.length
            ? [L`Showing ${this.results.length} / ${this.total}`]
            : [];
        if (hidden) parts.push(L`${hidden.toLocaleString()} hidden`);
        this.statusText.textContent = parts.join(' · ');
        this.moreButton.hidden = this.results.length >= this.total;
    }

    select([result]) {
        this.details.show(result ?? null, Boolean(result) && this.isInLibrary(result));
    }

    async openSource(result) {
        if (!result.url) return;
        try {
            await platform.openUrl(result.url);
        } catch (error) {
            toast.warning(L`Could not open the page: ${error.message}`);
        }
    }

    openSettings() {
        document.querySelector('cm-settings-workspace').open('cm-art-library-settings');
    }
}

customElements.define('cm-art-discover', ArtDiscover);
