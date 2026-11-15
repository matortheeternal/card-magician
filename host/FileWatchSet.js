import { watchFile } from './FileWatcher.js';

export default class FileWatchSet {
    #watchers = new Map();

    constructor(notify) {
        this.notify = notify;
    }

    async watch(id, filename) {
        if (typeof id !== 'string' || !id || this.#watchers.has(id))
            throw new TypeError('A unique file watch ID is required.');
        const entry = {};
        this.#watchers.set(id, entry);
        try {
            const close = await watchFile(filename, event => {
                if (this.#watchers.get(id) === entry) this.notify({ id, ...event });
            });
            if (this.#watchers.get(id) !== entry) return close();
            entry.close = close;
        } catch (error) {
            if (this.#watchers.get(id) === entry) this.#watchers.delete(id);
            throw error;
        }
    }

    unwatch(id) {
        this.#watchers.get(id)?.close?.();
        this.#watchers.delete(id);
    }

    clear() {
        for (const id of [...this.#watchers.keys()]) this.unwatch(id);
    }
}
