import platform from '../../../shared/platformAdapter.js';

const STORAGE_KEY = 'mtgrr-v1';
export const MTGRR_PROVIDERS = ['auto', 'webgpu', 'cpu', 'cuda', 'dml'];

function parseStored(stored) {
    const data = typeof stored === 'string' ? JSON.parse(stored) : stored;
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
}

export class MtgrrPreferences {
    #data = {};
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
            log('import-images').info('Could not load mtgrr preferences', error);
        }
    }

    get executable() {
        return this.#data.executable ?? '';
    }

    get provider() {
        const { provider } = this.#data;
        return MTGRR_PROVIDERS.includes(provider) ? provider : 'auto';
    }

    async setExecutable(executable) {
        await this.#set('executable', executable.trim());
    }

    async setProvider(provider) {
        await this.#set('provider', provider);
    }

    async #set(key, value) {
        this.#data[key] = value;
        changed(this, key);
        await platform.storeData(STORAGE_KEY, this.#data);
    }
}

export const mtgrrPreferences = new MtgrrPreferences();
