import platform from '../../shared/platformAdapter.js';
import { FILTERABLE_CATEGORIES } from './artCategories.js';
import { withRecentSearch } from './recentSearches.js';

const STORAGE_KEY = 'art-sources-v1';
export const DEFAULT_AETHER_INDEX_URL = 'http://localhost:8080';

function parseStored(stored) {
    const data = typeof stored === 'string' ? JSON.parse(stored) : stored;
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
}

export class ArtSourcePreferences {
    #data = { aetherIndexUrl: DEFAULT_AETHER_INDEX_URL };
    #loading = null;

    async ready() {
        this.#loading ??= this.#restore();
        await this.#loading;
    }

    async #restore() {
        try {
            const stored = await platform.getStoredData(STORAGE_KEY);
            Object.assign(this.#data, parseStored(stored));
        } catch (error) {
            log('art-library').info('Could not load art source preferences', error);
        }
    }

    get aetherIndexUrl() {
        return this.#data.aetherIndexUrl || DEFAULT_AETHER_INDEX_URL;
    }

    get hiddenCategories() {
        const { hiddenCategories } = this.#data;
        if (!Array.isArray(hiddenCategories)) return FILTERABLE_CATEGORIES;
        return FILTERABLE_CATEGORIES.filter(id => hiddenCategories.includes(id));
    }

    get recentSearches() {
        const { recentSearches } = this.#data;
        return Array.isArray(recentSearches) ? recentSearches : [];
    }

    async addRecentSearch(query) {
        await this.ready();
        await this.#setRecentSearches(withRecentSearch(this.recentSearches, query));
    }

    clearRecentSearches() {
        return this.#setRecentSearches([]);
    }

    async #setRecentSearches(searches) {
        this.#data.recentSearches = searches;
        changed(this, 'recentSearches');
        await platform.storeData(STORAGE_KEY, this.#data);
    }

    async setHiddenCategories(ids) {
        this.#data.hiddenCategories = ids;
        changed(this, 'hiddenCategories');
        await platform.storeData(STORAGE_KEY, this.#data);
    }

    async setAetherIndexUrl(url) {
        this.#data.aetherIndexUrl = url.trim();
        changed(this, 'aetherIndexUrl');
        await platform.storeData(STORAGE_KEY, this.#data);
    }
}

export const artSourcePreferences = new ArtSourcePreferences();
