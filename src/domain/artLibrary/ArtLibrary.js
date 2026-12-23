import platform from '../../shared/platformAdapter.js';
import { registerPendingSave } from '../../lifecycle.js';
import ArtAsset from './ArtAsset.js';
import LibraryRoot from './LibraryRoot.js';
import LibraryIndexer from './LibraryIndexer.js';
import { scanRoot } from './scanRoot.js';
import { normalizeTag } from './artTags.js';
import { artTagManager } from './artTagManager.js';
import { sourceUrlKey } from './sourceUrlKey.js';
import {
    deleteRootAssets, readLibrary, readRootAssets, thumbnailsFolder, writeLibrary,
    writeRootAssets
} from './libraryStore.js';

const SAVE_DELAY = 500;
const THUMBNAILS_URL = '/art-thumbs';

function overlapError(root) {
    const error = new Error(`The folder overlaps the library folder ${root.path}`);
    error.code = 'ROOT_OVERLAPS';
    error.root = root;
    return error;
}

export class ArtLibrary {
    roots = [];
    assets = [];
    indexer = new LibraryIndexer(this);
    #ids = new Set();
    #dirtyRoots = new Set();
    #libraryDirty = false;
    #opening = null;
    #scans = new Map();
    save = (() => this.#flush()).debounce(SAVE_DELAY);

    open() {
        this.#opening ??= this.#load();
        return this.#opening;
    }

    async #load() {
        const { roots } = await readLibrary();
        await artTagManager.load();
        await platform.mount(THUMBNAILS_URL, await thumbnailsFolder());
        registerPendingSave(this.save);
        for (const data of roots)
            await this.#attachRoot(new LibraryRoot(data), await readRootAssets(data.id));
        changed(this, 'assets');
    }

    async #attachRoot(root, assetData = []) {
        this.roots.push(root);
        await platform.mount(root.mountUrl, root.path);
        this.addAssets(assetData.map(data => new ArtAsset({ ...data, rootId: root.id })));
    }

    thumbnailUrl(asset) {
        return asset.hash ? `${THUMBNAILS_URL}/${asset.hash}.webp` : null;
    }

    rootOf(asset) {
        return this.roots.find(root => root.id === asset.rootId);
    }

    assetsOf(root) {
        return this.assets.filter(asset => asset.rootId === root.id);
    }

    contains(asset) {
        return this.#ids.has(asset.id);
    }

    get sourceUrlKeys() {
        const keys = new Set();
        for (const asset of this.assets) {
            const key = asset.sourceUrl && sourceUrlKey(asset.sourceUrl);
            if (key) keys.add(key);
        }
        return keys;
    }

    get tagCounts() {
        const counts = new Map();
        for (const asset of this.assets)
            for (const tag of asset.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
        return [...counts].sort(([a], [b]) => a.localeCompare(b));
    }

    addAssets(assets) {
        for (const asset of assets) {
            asset.root = this.rootOf(asset);
            this.#ids.add(asset.id);
            this.assets.push(asset);
        }
    }

    removeAssets(assets) {
        if (!assets.length) return;
        const removed = new Set(assets.map(asset => asset.id));
        for (const id of removed) this.#ids.delete(id);
        this.assets = this.assets.filter(asset => !removed.has(asset.id));
    }

    async addRoot(path) {
        const overlapping = this.roots.find(root => root.overlaps(path));
        if (overlapping) throw overlapError(overlapping);
        const root = new LibraryRoot({ path });
        await this.#attachRoot(root);
        this.#markLibraryDirty();
        changed(this, 'roots');
        await this.scan(root);
        return root;
    }

    async removeRoot(root) {
        this.removeAssets(this.assetsOf(root));
        this.roots = this.roots.filter(other => other !== root);
        this.#dirtyRoots.delete(root.id);
        await platform.unmount(root.mountUrl);
        await deleteRootAssets(root.id);
        this.#markLibraryDirty();
        changed(this, ['roots', 'assets']);
    }

    setPolicy(root, profile) {
        root.policy = profile.changesNothing ? null : profile;
        this.#markLibraryDirty();
        changed(this, 'roots');
    }

    setOrganizePattern(root, pattern) {
        root.organizePattern = pattern;
        this.#markLibraryDirty();
    }

    scan(root) {
        if (!this.#scans.has(root)) {
            const scan = this.#scanAndIndex(root)
                .finally(() => this.#scans.delete(root));
            this.#scans.set(root, scan);
        }
        return this.#scans.get(root);
    }

    async scanAll() {
        await Promise.all(this.roots.map(root => this.scan(root)));
    }

    async #scanAndIndex(root) {
        await scanRoot(this, root);
        changed(this, ['roots', 'assets']);
        this.indexer.enqueue(this.assetsOf(root).filter(asset => asset.needsIndexing));
    }

    reindex(asset) {
        asset.hash = null;
        this.indexer.enqueue([asset]);
    }

    relocate(asset, path, { size, modifiedAt }) {
        Object.assign(asset, { path, size, modifiedAt });
        this.markRootDirty(asset.root);
    }

    recordAnalysis(asset, { hash, width, height, perceptualHash, centerHash }) {
        Object.assign(asset, { hash, width, height, perceptualHash, centerHash });
        this.markRootDirty(asset.root);
    }

    addTag(assets, text) {
        const tag = normalizeTag(text);
        if (!tag) return;
        for (const asset of assets) {
            if (asset.hasTag(tag)) continue;
            asset.tags = [...asset.tags, tag].sort((a, b) => a.localeCompare(b));
            this.markRootDirty(asset.root);
        }
        changed(this, 'assets');
    }

    removeTag(assets, tag) {
        for (const asset of assets) {
            if (!asset.hasTag(tag)) continue;
            asset.tags = asset.tags.filter(other => other !== tag);
            this.markRootDirty(asset.root);
        }
        changed(this, 'assets');
    }

    setMetadata(assets, field, value) {
        for (const asset of assets) {
            asset[field] = value;
            this.markRootDirty(asset.root);
        }
        changed(this, 'assets');
    }

    applyCredits(proposals) {
        for (const { asset, credits } of proposals) {
            Object.assign(asset, credits);
            this.markRootDirty(asset.root);
        }
        changed(this, 'assets');
    }

    ignore(assets) {
        for (const asset of assets) {
            asset.root.ignore(asset.path);
            this.markRootDirty(asset.root);
        }
        this.removeAssets(assets);
        this.#markLibraryDirty();
        changed(this, 'assets');
    }

    ignoreFolder(root, folder) {
        root.ignore(folder);
        const ignored = this.assetsOf(root).filter(asset => root.isIgnored(asset.path));
        this.removeAssets(ignored);
        this.markRootDirty(root);
        this.#markLibraryDirty();
        changed(this, 'assets');
    }

    async trash(assets) {
        const results = await Promise.all(assets.map(asset => this.#trashAsset(asset)));
        const trashed = assets.filter((asset, index) => results[index]);
        this.removeAssets(trashed);
        for (const asset of trashed) this.markRootDirty(asset.root);
        changed(this, 'assets');
        return { trashed, failed: assets.length - trashed.length };
    }

    async #trashAsset(asset) {
        try {
            await platform.trashItem(await asset.filePath());
            return true;
        } catch (error) {
            const message = `Could not move ${asset.location} to the trash`;
            log('art-library').warn(message, error);
            return false;
        }
    }

    markRootDirty(root) {
        this.#dirtyRoots.add(root.id);
        void this.save();
    }

    #markLibraryDirty() {
        this.#libraryDirty = true;
        void this.save();
    }

    async #flush() {
        const rootIds = [...this.#dirtyRoots];
        this.#dirtyRoots.clear();
        if (this.#libraryDirty) {
            this.#libraryDirty = false;
            await writeLibrary(this.roots);
        }
        const dirtyRoots = this.roots.filter(root => rootIds.includes(root.id));
        for (const root of dirtyRoots)
            await writeRootAssets(root.id, this.assetsOf(root));
    }
}

export const artLibrary = new ArtLibrary();
