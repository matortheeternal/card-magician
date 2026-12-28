import platform from '../../../shared/platformAdapter.js';

const STORAGE_KEY = 'art-courier-v1';
const COURIER_FOLDER_NAME = 'Art Courier';

function parseStored(stored) {
    const data = typeof stored === 'string' ? JSON.parse(stored) : stored;
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
}

export function defaultCourierFolder() {
    const downloads = appEnvironment.paths.downloads;
    return downloads ? `${downloads}/${COURIER_FOLDER_NAME}` : '';
}

export class ArtCourierPreferences {
    #data = { enabled: false, folder: '' };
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
            log('art-library').info('Could not load Art Courier preferences', error);
        }
    }

    get enabled() {
        return this.#data.enabled === true;
    }

    get customFolder() {
        return this.#data.folder ?? '';
    }

    get folder() {
        return this.customFolder.trim() || defaultCourierFolder();
    }

    get isCollecting() {
        return this.enabled && Boolean(this.folder);
    }

    async setEnabled(enabled) {
        this.#data.enabled = enabled;
        await platform.storeData(STORAGE_KEY, this.#data);
    }

    async setFolder(folder) {
        this.#data.folder = folder.trim();
        await platform.storeData(STORAGE_KEY, this.#data);
    }
}

export const artCourierPreferences = new ArtCourierPreferences();
