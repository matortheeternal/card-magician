import platform from '../../../shared/platformAdapter.js';

const STORAGE_KEY = 'art-view-v1';
const DEFAULT_THUMBNAIL_SIZE = 160;
export const THUMBNAIL_SIZES = { min: 96, max: 384, step: 32 };

function parseStored(stored) {
    const data = typeof stored === 'string' ? JSON.parse(stored) : stored;
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
}

function validSize(size) {
    const { min, max } = THUMBNAIL_SIZES;
    const number = Number(size) || DEFAULT_THUMBNAIL_SIZE;
    return Math.min(max, Math.max(min, number));
}

export class ArtViewPreferences {
    #data = {};
    #loading = null;

    constructor({
        load = () => platform.getStoredData(STORAGE_KEY),
        save = data => platform.storeData(STORAGE_KEY, data)
    } = {}) {
        Object.assign(this, { load, save });
    }

    ready() {
        this.#loading ??= this.#restore();
        return this.#loading;
    }

    async #restore() {
        try {
            this.#data = { ...parseStored(await this.load()), ...this.#data };
        } catch (error) {
            log('art-library').info('Could not load art view preferences', error);
        }
        changed(this, 'thumbnailSize');
    }

    get thumbnailSize() {
        return validSize(this.#data.thumbnailSize);
    }

    async setThumbnailSize(size) {
        const next = validSize(size);
        if (next === this.thumbnailSize) return;
        this.#data.thumbnailSize = next;
        changed(this, 'thumbnailSize');
        await this.save(this.#data);
    }

    stepThumbnailSize(steps) {
        return this.setThumbnailSize(this.thumbnailSize + steps * THUMBNAIL_SIZES.step);
    }
}

export const artViewPreferences = new ArtViewPreferences();
