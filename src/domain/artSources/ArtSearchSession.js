const PAGE_SIZE = 60;
export const DEFAULT_ARTIST_CAP = 3;

export default class ArtSearchSession {
    layers = [];
    draft = '';
    artistCap = DEFAULT_ARTIST_CAP;
    mode = 'artworks';
    #request = 0;

    constructor({ getSource, getExclude }) {
        this.getSource = getSource;
        this.getExclude = getExclude;
        this.#clearResults();
    }

    #clearResults() {
        Object.assign(this, {
            items: [], interpretedLayers: [], total: 0, hidden: {}, tookMs: null,
            hasMore: false, isLoading: false, error: null
        });
    }

    get requestLayers() {
        return [...this.layers, this.draft].filter(Boolean);
    }

    get hasQuery() {
        return this.requestLayers.length > 0;
    }

    get hasAnswer() {
        return this.tookMs !== null;
    }

    search(query) {
        this.draft = query.trim();
        return this.run();
    }

    startOver(query) {
        this.layers = [];
        return this.search(query);
    }

    stack(query) {
        const layer = query.trim();
        if (layer) this.layers.push(layer);
        this.draft = '';
        return this.run();
    }

    removeLayer(index) {
        this.layers.splice(index, 1);
        return this.run();
    }

    editLayer(index) {
        const [layer] = this.layers.splice(index, 1);
        if (this.draft) this.layers.push(this.draft);
        this.draft = layer;
        return this.run();
    }

    setArtistCap(cap) {
        this.artistCap = cap;
        return this.run();
    }

    setMode(mode) {
        this.mode = mode;
        this.#clearResults();
        return this.run();
    }

    run() {
        if (this.hasQuery) return this.#fetchPage(0);
        this.#request++;
        this.#clearResults();
        changed(this, ['results', 'state']);
    }

    loadMore() {
        if (this.isLoading || !this.hasMore) return;
        return this.#fetchPage(this.items.length);
    }

    async #fetchPage(offset) {
        const request = ++this.#request;
        this.isLoading = true;
        this.error = null;
        changed(this, 'state');
        try {
            const page = await this.#requestPage(offset);
            if (request === this.#request) this.#accept(page, offset);
        } catch (error) {
            if (request === this.#request) this.#fail(error, offset);
        }
    }

    async #requestPage(offset) {
        const source = await this.getSource();
        return source.search({
            layers: this.requestLayers, offset, limit: PAGE_SIZE, mode: this.mode,
            artistCap: this.artistCap, exclude: this.getExclude()
        });
    }

    #accept({ items, layers, total, hidden, tookMs }, offset) {
        Object.assign(this, {
            items: offset ? [...this.items, ...items] : items,
            interpretedLayers: layers, total, hidden, tookMs,
            hasMore: items.length === PAGE_SIZE, isLoading: false
        });
        changed(this, offset ? 'state' : ['results', 'state']);
    }

    #fail(error, offset) {
        if (!offset) this.#clearResults();
        this.isLoading = false;
        this.error = error;
        changed(this, ['error', 'state']);
    }
}
