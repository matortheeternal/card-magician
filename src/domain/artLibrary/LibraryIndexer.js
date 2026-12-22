import platform from '../../shared/platformAdapter.js';
import { analyzeImage } from './analyzeImage.js';
import { writeThumbnail } from './libraryStore.js';

const CONCURRENCY = 3;

export default class LibraryIndexer {
    #queue = [];
    #queued = new Set();
    #active = 0;
    completed = 0;
    failed = 0;

    constructor(library) {
        this.library = library;
    }

    get pending() {
        return this.#queue.length + this.#active;
    }

    get total() {
        return this.completed + this.pending;
    }

    enqueue(assets) {
        for (const asset of assets) {
            if (this.#queued.has(asset)) continue;
            this.#queued.add(asset);
            this.#queue.push(asset);
        }
        changed(this, 'progress');
        this.#pump();
    }

    #pump() {
        while (this.#active < CONCURRENCY && this.#queue.length)
            void this.#run(this.#queue.shift());
    }

    async #run(asset) {
        this.#active++;
        try {
            await this.#index(asset);
        } catch (error) {
            this.failed++;
            log('art-library').warn(`Could not index ${asset.location}`, error);
        } finally {
            this.#finish(asset);
        }
    }

    async #index(asset) {
        if (!this.library.contains(asset)) return;
        const bytes = await platform.readBinaryFile(await asset.filePath());
        const { thumbnail, ...analysis } = await analyzeImage(bytes);
        await writeThumbnail(analysis.hash, thumbnail);
        this.library.recordAnalysis(asset, analysis);
    }

    #finish(asset) {
        this.#active--;
        this.#queued.delete(asset);
        this.completed++;
        if (this.pending === 0) this.#resetCounts();
        changed(this, 'progress');
        this.#pump();
    }

    #resetCounts() {
        this.completed = 0;
        this.failed = 0;
    }
}
