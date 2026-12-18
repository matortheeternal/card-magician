import platform from '../../shared/platformAdapter.js';
import { encodeCanvas } from '../../shared/canvasEncoding.js';

const report = createReporter({ unit: 'ImageCache' });

const MIME_TYPES = {
    webp: 'image/webp', png: 'image/png', jpeg: 'image/jpeg', jpg: 'image/jpeg'
};

function mimeTypeOf(filename) {
    return MIME_TYPES[filename.split('.').pop()] ?? 'application/octet-stream';
}

function defaultCachePath() {
    return appEnvironment.paths.imageCache
        ?? `${appEnvironment.paths.data}/cache/images`;
}

/**
 * Stores the images ImageOps render, by the hash of the operation that made
 * them, in memory and on disk. Every cached image is handed out as an object
 * URL, whether it was rendered in this session or read back from disk, so an
 * image looks the same to its users wherever it came from.
 *
 * The disk cache is read on demand rather than preloaded, so a cache shared by
 * several Card Magician processes (--image-cache-dir) also serves images that
 * another process rendered after this one started.
 */
export class ImageCache {
    cache = new Map();
    objectUrlMap = new Map();

    constructor(cachePath) {
        this.cachePath = cachePath;
    }

    fullPath(filename) {
        return `${this.cachePath}/${filename}`;
    }

    has(filename) {
        return this.cache.has(this.fullPath(filename));
    }

    get(filename) {
        return this.cache.get(this.fullPath(filename));
    }

    remember(filename, blob) {
        const objectUrl = URL.createObjectURL(blob);
        this.objectUrlMap.set(objectUrl, filename);
        this.cache.set(this.fullPath(filename), objectUrl);
        return objectUrl;
    }

    /**
     * Reads a previously saved image from disk.
     *
     * @param {string} filename
     * @returns {Promise<string|null>} an object URL, or null when the image
     *     is not on disk.
     */
    async load(filename) {
        if (this.has(filename)) return this.get(filename);
        let data;
        try {
            data = await platform.readBinaryFile(this.fullPath(filename));
        } catch {
            return null;
        }
        if (!data?.byteLength) return null;
        return this.remember(filename, new Blob([data], { type: mimeTypeOf(filename) }));
    }

    reset() {
        this.cache.clear();
        this.objectUrlMap.forEach((_, url) => URL.revokeObjectURL(url));
        this.objectUrlMap.clear();
    }

    async clear() {
        this.reset();
        await platform.rmrf(this.cachePath);
        await platform.createDirectory(this.cachePath);
    }

    async saveBlobToDisk(blob, fullPath) {
        const arrayBuffer = await blob.arrayBuffer();
        await platform.writeBinaryFile(fullPath, new Uint8Array(arrayBuffer));
    }

    async save(filename, canvas, imageFormat, imageQuality) {
        const fullPath = this.fullPath(filename);
        const blob = await encodeCanvas(canvas, imageFormat, imageQuality);
        const objectUrl = this.remember(filename, blob);
        this.saveBlobToDisk(blob, fullPath).catch(error => {
            report('save', error, [filename, fullPath]);
            log('cache').error(error);
        });
        return objectUrl;
    }
}

const imageCache = new ImageCache(defaultCachePath());
export default imageCache;
