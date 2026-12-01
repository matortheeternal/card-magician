import platform from '../../shared/platformAdapter.js';

const storageKey = 'extension-updates-v1';

function parseStored(stored) {
    const data = typeof stored === 'string' ? JSON.parse(stored) : stored;
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
}

export class UpdatePreferences {
    #data = {
        ignored: {}, dismissed: [], checkAtStartup: true, checkApplicationAtStartup: true
    };
    #loading;

    constructor({
        load = () => platform.getStoredData(storageKey),
        save = data => platform.storeData(storageKey, data)
    } = {}) {
        Object.assign(this, { load, save });
    }

    async ready() {
        this.#loading ??= this.restore();
        await this.#loading;
    }

    async restore() {
        try {
            Object.assign(this.#data, parseStored(await this.load()));
        } catch (error) {
            log('startup').info('Could not load extension update preferences', error);
        }
    }

    async persist() {
        try {
            await this.save(this.#data);
        } catch (error) {
            log('fs').error('Could not save extension update preferences', error);
        }
    }

    get checkAtStartup() {
        return this.#data.checkAtStartup !== false;
    }

    setCheckAtStartup(enabled) {
        this.#data.checkAtStartup = enabled;
        return this.persist();
    }

    get checkApplicationAtStartup() {
        return this.#data.checkApplicationAtStartup !== false;
    }

    setCheckApplicationAtStartup(enabled) {
        this.#data.checkApplicationAtStartup = enabled;
        return this.persist();
    }

    isDismissed(key) {
        return this.#data.dismissed.includes(key);
    }

    dismiss(keys) {
        this.#data.dismissed = keys;
        return this.persist();
    }

    isIgnored(id, version) {
        return this.#data.ignored[id] === version;
    }

    ignore(id, version) {
        this.#data.ignored[id] = version;
        return this.persist();
    }

    stopIgnoring(id) {
        delete this.#data.ignored[id];
        return this.persist();
    }
}

export const updatePreferences = new UpdatePreferences();
