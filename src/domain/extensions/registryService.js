import platform from '../../shared/platformAdapter.js';

const storageKey = 'extension-registry-v1';
const freshness = 5 * 60 * 1000;

function nextCatalogOffset(page, offset, count) {
    if (page.nextOffset === null) return null;
    if (!Number.isInteger(page.nextOffset) || page.nextOffset <= offset
        || count > 10000) throw new Error('Invalid catalog pagination.');
    return page.nextOffset;
}

export class RegistryService {
    constructor({
        request = (endpoint, etag) => platform.registryRequest(endpoint, etag),
        load = () => platform.getStoredData(storageKey),
        save = data => platform.storeData(storageKey, data),
        clock = Date.now
    } = {}) {
        Object.assign(this, { request, load, save, clock });
        this.cache = {};
        this.pending = new Map();
        this.offline = false;
    }

    async ready() {
        this.loading ??= this.loadCache();
        await this.loading;
    }

    async loadCache() {
        try {
            const stored = await this.load();
            const data = typeof stored === 'string' ? JSON.parse(stored) : stored;
            if (data && typeof data === 'object' && !Array.isArray(data))
                this.cache = data;
        } catch { return; }
    }

    async saveCache() {
        try {
            await this.save(this.cache);
        } catch { return; }
    }

    async json(endpoint, refresh = false) {
        await this.ready();
        if (this.pending.has(endpoint)) return this.pending.get(endpoint);
        const cached = this.cache[endpoint];
        if (!refresh && cached && this.clock() - cached.time < freshness)
            return cached.data;
        const task = this.fetchOrFallBack(endpoint, cached);
        this.pending.set(endpoint, task);
        try { return await task; } finally { this.pending.delete(endpoint); }
    }

    async fetchOrFallBack(endpoint, cached) {
        try {
            return await this.fetch(endpoint, cached);
        } catch (error) {
            if (error.code?.startsWith('REGISTRY_4')) throw error;
            this.offline = true;
            if (cached) return cached.data;
            throw error;
        }
    }

    async fetch(endpoint, cached) {
        const response = await this.request(endpoint, cached?.etag);
        const data = response.status === 304 ? cached?.data : response.data;
        if (!data) throw new Error('Invalid registry response.');
        this.cache[endpoint] = {
            data, time: this.clock(), etag: response.etag ?? cached?.etag
        };
        await this.saveCache();
        return data;
    }

    expireVersionLists() {
        for (const [endpoint, cached] of Object.entries(this.cache)) {
            if (!endpoint.endsWith('/versions')) continue;
            cached.time = this.clock() - freshness;
        }
    }

    async catalogPage(offset, refresh) {
        const page = await this.json(`/v1/extensions?limit=100&offset=${offset}`,
                                     refresh);
        if (!Array.isArray(page.extensions)) throw new Error('Invalid catalog.');
        return page;
    }

    async catalog({ refresh = false } = {}) {
        await this.ready();
        this.offline = false;
        if (refresh) this.expireVersionLists();
        const result = [];
        for (let offset = 0; offset !== null;) {
            const page = await this.catalogPage(offset, refresh);
            result.push(...page.extensions);
            offset = nextCatalogOffset(page, offset, result.length);
        }
        return result;
    }

    async versions(id, { refresh = false } = {}) {
        const endpoint = `/v1/extensions/${encodeURIComponent(id)}/versions`;
        let data;
        try {
            data = await this.json(endpoint, refresh);
        } catch (error) {
            if (error.code === 'REGISTRY_404') return [];
            throw error;
        }
        if (!Array.isArray(data.versions)) throw new Error('Invalid release list.');
        return data.versions;
    }
}

export const registryService = new RegistryService();
