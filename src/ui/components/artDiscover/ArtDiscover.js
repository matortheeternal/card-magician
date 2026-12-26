import ReactiveComponent from '../ReactiveComponent.js';
import platform from '../../../shared/platformAdapter.js';
import { artLibrary } from '../../../domain/artLibrary/ArtLibrary.js';
import { sourceUrlKey } from '../../../domain/artLibrary/sourceUrlKey.js';
import { excludedCategories } from '../../../domain/artSources/artCategories.js';
import ArtSearchSession from '../../../domain/artSources/ArtSearchSession.js';
import { getArtSource } from '../../../domain/artSources/artSources.js';
import {
    artSourcePreferences
} from '../../../domain/artSources/artSourcePreferences.js';
import { createDiscoverTilePresenter } from './discoverTilePresenter.js';
import { discoverStatus } from './discoverStatus.js';
import '../artGrid/ArtGrid.js';
import '../artArtistList/ArtArtistList.js';
import '../artDiscoverFilters/ArtDiscoverFilters.js';
import '../artDiscoverIntro/ArtDiscoverIntro.js';
import '../artDropOverlay/ArtDropOverlay.js';
import '../artResultDetails/ArtResultDetails.js';
import '../artSearchBar/ArtSearchBar.js';
import '../artSearchLayers/ArtSearchLayers.js';

const L = localize('art-discover');
const LOAD_MARGIN = 800;

function isNearEnd({ clientHeight, scrollHeight, scrollTop }) {
    return clientHeight > 0 && scrollHeight - scrollTop - clientHeight < LOAD_MARGIN;
}

export default class ArtDiscover extends ReactiveComponent {
    selected = null;
    session = new ArtSearchSession({
        getSource: getArtSource,
        getExclude: () => excludedCategories(artSourcePreferences.hiddenCategories)
    });
    #libraryKeys = new Set();
    #activated = false;

    get searchBar() { return this.querySelector('cm-art-search-bar'); }
    get layers() { return this.querySelector('cm-art-search-layers'); }
    get filters() { return this.querySelector('cm-art-discover-filters'); }
    get intro() { return this.querySelector('cm-art-discover-intro'); }
    get grid() { return this.querySelector('cm-art-grid'); }
    get artistList() { return this.querySelector('cm-art-artist-list'); }
    get details() { return this.querySelector('cm-art-result-details'); }
    get emptyState() { return this.querySelector('.art-empty'); }
    get emptyMessage() { return this.emptyState.querySelector('p'); }
    get settingsButton() { return this.emptyState.querySelector('ltc-button'); }
    get loader() { return this.querySelector('.art-loading'); }
    get statusBar() { return this.querySelector('.status-bar'); }
    get statusText() { return this.querySelector('.art-status'); }
    get moreButton() { return this.querySelector('[data-click-action="loadMore"]'); }
    get resultViews() { return { artworks: this.grid, artists: this.artistList }; }
    get resultView() { return this.resultViews[this.session.mode]; }

    connectedCallback() {
        this.render();
        this.bind();
        this.searchBar.suggest = text => this.suggest(text);
        this.grid.presenter = createDiscoverTilePresenter(
            result => this.isInLibrary(result)
        );
        this.update();
    }

    render() {
        this.innerHTML = `
            <section class="art-discover-main" aria-label="${L`Discover art`}">
                <header>
                    <cm-art-search-bar></cm-art-search-bar>
                    <div class="art-search-options">
                        <cm-art-search-layers hidden></cm-art-search-layers>
                        <cm-art-discover-filters></cm-art-discover-filters>
                    </div>
                </header>
                <ltc-icon library="core" name="spinner"
                    class="art-loading" hidden></ltc-icon>
                <cm-art-discover-intro></cm-art-discover-intro>
                <div class="art-empty" hidden>
                    <p class="text-muted"></p>
                    <ltc-button size="small" data-click-action="openSettings">
                        ${L`Art library settings`}
                    </ltc-button>
                </div>
                <cm-art-grid hidden></cm-art-grid>
                <cm-art-artist-list hidden></cm-art-artist-list>
                <footer class="status-bar" hidden>
                    <span class="art-status"></span>
                    <ltc-button size="small" variant="text" data-click-action="loadMore"
                        hidden>${L`Load more`}</ltc-button>
                </footer>
            </section>
            <cm-art-result-details hidden></cm-art-result-details>
            <cm-art-drop-overlay></cm-art-drop-overlay>`;
    }

    bind() {
        this.handleEvents('click', {
            loadMore: () => this.session.loadMore(),
            openSettings: () => this.openSettings()
        });
        this.bindSearchEvents();
        this.bindResultEvents();
        this.watch('results', this.session, 'results', () => this.resetResults());
        this.watch('state', this.session, 'state', () => this.update());
        this.watch('error', this.session, 'error', () => this.reportError());
    }

    bindSearchEvents() {
        const { session } = this;
        this.on('cm-art-search', ({ detail }) => this.searchFor(detail.query));
        this.on('cm-art-discover-query', ({ detail }) => this.searchFor(detail.query));
        this.on('cm-art-search-stack', ({ detail }) => this.stack(detail.query));
        this.on('cm-art-layer-edit', ({ detail }) => this.editLayer(detail.index));
        this.on('cm-art-layer-remove', ({ detail }) => session.removeLayer(detail.index));
        this.on('cm-art-cap-change', ({ detail }) => session.setArtistCap(detail.cap));
        this.on('cm-art-mode-change', ({ detail }) => session.setMode(detail.mode));
        this.on('cm-art-hidden-categories-change', ({ detail }) => {
            void artSourcePreferences.setHiddenCategories(detail.hiddenCategories);
        });
        this.on('cm-art-search-image', ({ detail }) => {
            void this.searchByImage(source => source.uploadImage(detail.file));
        });
        this.on('cm-art-search-image-url', ({ detail }) => {
            void this.searchByImage(source => source.uploadImageUrl(detail.url));
        });
    }

    bindResultEvents() {
        this.on('cm-art-selection-change', ({ detail }) => this.select(detail.assets));
        this.on('cm-art-open', ({ detail }) => this.openSource(detail.asset));
        this.on('cm-art-tile-action', ({ detail }) => {
            this.searchFor(`like:${detail.asset.id}`);
        });
        for (const view of Object.values(this.resultViews))
            view.addEventListener('scroll', () => this.loadMoreNearEnd());
    }

    async activate() {
        if (this.#activated) return;
        this.#activated = true;
        await Promise.all([artLibrary.open(), artSourcePreferences.ready()]);
        this.watch('library', artLibrary, 'assets', () => this.refreshLibraryMatches());
        const preferences = ['aetherIndexUrl', 'hiddenCategories'];
        this.watch('preferences', artSourcePreferences, preferences, () => {
            void this.session.run();
        });
        this.refreshLibraryMatches();
        this.searchBar.focus();
    }

    isInLibrary(result) {
        return this.#libraryKeys.has(sourceUrlKey(result.url));
    }

    refreshLibraryMatches() {
        this.#libraryKeys = artLibrary.sourceUrlKeys;
        this.update();
        this.showDetails();
    }

    searchFor(query) {
        this.searchBar.value = query;
        return this.session.search(query);
    }

    startSearch(query) {
        this.searchBar.value = query;
        return this.session.startOver(query);
    }

    stack(query) {
        this.searchBar.value = '';
        return this.session.stack(query);
    }

    editLayer(index) {
        this.searchBar.value = this.session.layers[index];
        return this.session.editLayer(index);
    }

    async searchByImage(upload) {
        try {
            const id = await upload(await getArtSource());
            await this.searchFor(`img:${id}`);
        } catch (error) {
            toast.warning(L`Could not search by that image: ${error.message}`);
        }
    }

    async suggest(text) {
        try {
            return await (await getArtSource()).suggest(text);
        } catch (error) {
            log('art-library').info('Could not load art search suggestions', error);
            return [];
        }
    }

    loadMoreNearEnd() {
        if (this.session.error || !isNearEnd(this.resultView)) return;
        void this.session.loadMore();
    }

    resetResults() {
        this.grid.select([]);
        this.resultView.scrollTop = 0;
    }

    update() {
        const { session } = this;
        this.layers.show(session);
        this.filters.show(session, artSourcePreferences.hiddenCategories);
        this.updateResults();
        this.updateEmptyState();
        this.statusBar.hidden = !session.hasAnswer;
        this.statusText.textContent = discoverStatus(session);
        this.moreButton.hidden = !session.hasMore;
        this.loadMoreNearEnd();
    }

    updateResults() {
        const { items, isLoading, hasQuery } = this.session;
        this.resultView.show(items);
        for (const view of Object.values(this.resultViews))
            view.hidden = view !== this.resultView || !items.length;
        this.intro.hidden = hasQuery;
        this.details.hidden = !hasQuery;
        this.loader.hidden = !isLoading || items.length > 0;
        this.toggleAttribute('loading', isLoading);
    }

    updateEmptyState() {
        const { items, isLoading, error, hasAnswer } = this.session;
        const hasMessage = !isLoading && !items.length && (error || hasAnswer);
        this.emptyState.hidden = !hasMessage;
        this.settingsButton.hidden = !error;
        this.emptyMessage.textContent = error
            ? this.errorMessage(error)
            : L`No art matches this search.`;
    }

    errorMessage(error) {
        if (error.code === 'ART_SOURCE_HTTP')
            return L`The search failed. ${error.message}`;
        const url = artSourcePreferences.aetherIndexUrl;
        return L`aether-index could not be reached at ${url}: ${error.message}`;
    }

    reportError() {
        const { error, items } = this.session;
        log('art-library').warn('aether-index search failed', error);
        if (items.length) toast.warning(this.errorMessage(error));
    }

    select([result]) {
        this.selected = result ?? null;
        this.showDetails();
        if (result) void this.loadTraits(result);
    }

    showDetails() {
        const { selected } = this;
        this.details.show(selected, Boolean(selected) && this.isInLibrary(selected));
    }

    async loadTraits(result) {
        try {
            const groups = await (await getArtSource()).describe(result);
            if (result === this.selected) this.details.showTraits(groups);
        } catch (error) {
            log('art-library').info(`Could not describe ${result.key}`, error);
        }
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
