import { loadImage } from '../../shared/imageUtils.js';
import platform from '../../shared/platformAdapter.js';
import { encodeCanvas } from '../../shared/canvasEncoding.js';

const report = createReporter({ unit: 'ImageCache' });

export class ImageCache {
    localPath = 'cache/images';
    cache = new Map();
    objectUrlMap = new Map();

    constructor(basePath) {
        this.cachePath = `${basePath}/${this.localPath}`;
    }

    has(filename) {
        const fullPath = `${this.cachePath}/${filename}`;
        return this.cache.has(fullPath);
    }

    get(filename) {
        const fullPath = `${this.cachePath}/${filename}`;
        return this.cache.get(fullPath);
    }

    async preload() {
        const entries = await platform.readDirectory(this.cachePath);
        for (const { type, entry } of entries) {
            if (type !== 'FILE') continue;
            const localPath = `${this.localPath}/${entry}`;
            const fullPath = `${this.cachePath}/${entry}`;
            await loadImage(localPath);
            this.cache.set(fullPath, localPath);
        }
    }

    reset() {
        this.cache.clear();
        this.objectUrlMap.forEach(url => URL.revokeObjectURL(url));
        this.objectUrlMap.clear();
    }

    async clear() {
        this.cache.clear();
        await platform.rmrf(this.cachePath);
        await platform.createDirectory(this.cachePath);
    }

    async saveBlobToDisk(blob, localPath, fullPath) {
        const arrayBuffer = await blob.arrayBuffer();
        const uint8 = new Uint8Array(arrayBuffer);
        await platform.writeBinaryFile(fullPath, uint8);
        this.cache.set(fullPath, localPath);
    }

    async save(filename, canvas, imageFormat, imageQuality) {
        const fullPath = `${this.cachePath}/${filename}`;
        const localPath = `${this.localPath}/${filename}`;
        const blob = await encodeCanvas(canvas, imageFormat, imageQuality);
        const objectUrl = URL.createObjectURL(blob);
        this.objectUrlMap.set(objectUrl, localPath);
        this.cache.set(fullPath, objectUrl);
        this.saveBlobToDisk(blob, localPath, fullPath).catch(error => {
            report('save', error, [localPath, fullPath]);
            log('cache').error(error);
        });
        return objectUrl;
    }
}

const imageCache = new ImageCache(appEnvironment.paths.data);
export default imageCache;
