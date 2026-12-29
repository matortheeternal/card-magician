import platform from '../../shared/platformAdapter.js';
import { registerPendingSave } from '../../lifecycle.js';
import ArtAsset from './ArtAsset.js';
import LibraryRoot from './LibraryRoot.js';
import PrimaryRoots from './PrimaryRoots.js';
import InboxRoot from './courier/InboxRoot.js';
import { artCourierPreferences } from './courier/artCourierPreferences.js';
import LibraryIndexer from './LibraryIndexer.js';
import { scanRoot } from './scanRoot.js';
import { countTags, normalizeTag } from './artTags.js';
import { artTagManager } from './artTagManager.js';
import { sourceUrlKey } from './sourceUrlKey.js';
import { trashArtFile } from './operations/artFiles.js';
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
    inbox = null;
    assets = [];
    indexer = new LibraryIndexer(this);
    #primaryRoots = new PrimaryRoots();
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
        const { roots, primaryRoots } = await readLibrary();
        this.#primaryRoots = new PrimaryRoots(primaryRoots);
        await artTagManager.load();
        await platform.mount(THUMBNAILS_URL, await thumbnailsFolder());
        registerPendingSave(this.save);
        for (const data of roots) {
            const root = new LibraryRoot(data);
            this.roots.push(root);
            await this.#mountRoot(root, await readRootAssets(data.id));
        }
        await this.#attachInbox();
        changed(this, 'assets');
    }

    async #mountRoot(root, assetData = []) {
        await platform.mount(root.mountUrl, root.path);
        this.addAssets(assetData.map(data => new ArtAsset({ ...data, rootId: root.id })));
    }

    async #attachInbox() {
        await artCourierPreferences.ready();
        if (!artCourierPreferences.showsInbox) return;
        this.inbox = new InboxRoot(artCourierPreferences.folder);
        await this.inbox.prepare();
        await this.#mountRoot(this.inbox, await readRootAssets(InboxRoot.ID));
    }

    async #detachInbox() {
        if (!this.inbox) return;
        await this.#flush();
        this.removeAssets(this.assetsOf(this.inbox));
        await platform.unmount(this.inbox.mountUrl);
        this.inbox = null;
    }

    async reloadInbox() {
        await this.open();
        await this.#detachInbox();
        await this.#attachInbox();
        changed(this, ['roots', 'assets']);
        if (this.inbox) await this.scan(this.inbox);
    }

    get allRoots() {
        return this.inbox ? [this.inbox, ...this.roots] : this.roots;
    }

    thumbnailUrl(asset) {
        return asset.hash ? `${THUMBNAILS_URL}/${asset.hash}.webp` : null;
    }

    rootOf(asset) {
        return this.allRoots.find(root => root.id === asset.rootId);
    }

    assetsOf(root) {
        return this.assets.filter(asset => asset.rootId === root.id);
    }

    primaryRootOf(project) {
        return this.roots.find(root => this.#primaryRoots.isPrimary(project, root));
    }

    assetsFor(project) {
        const root = this.primaryRootOf(project);
        return root ? this.assetsOf(root) : this.assets;
    }

    moveTargetsFor(project) {
        const primary = this.primaryRootOf(project);
        if (!primary) return this.roots;
        return [primary, ...this.roots.filter(root => root !== primary)];
    }

    togglePrimaryRoot(project, root) {
        this.#primaryRoots.toggle(project, root);
        this.#markLibraryDirty();
        changed(this, 'roots');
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
        return countTags(this.assets);
    }

    addAssets(assets) {
        for (const asset of assets) {
            asset.root = this.rootOf(asset);
            this.#ids.add(asset.id);
            this.assets.push(asset);
        }
    }

    transfer(asset, root, path, { size, modifiedAt }) {
        this.markRootDirty(asset.root);
        Object.assign(asset, { rootId: root.id, root, path, size, modifiedAt });
        this.markRootDirty(root);
    }

    removeAssets(assets) {
        if (!assets.length) return;
        const removed = new Set(assets.map(asset => asset.id));
        for (const id of removed) this.#ids.delete(id);
        this.assets = this.assets.filter(asset => !removed.has(asset.id));
    }

    async addRoot(path) {
        const overlapping = this.allRoots.find(root => root.overlaps(path));
        if (overlapping) throw overlapError(overlapping);
        const root = new LibraryRoot({ path });
        this.roots.push(root);
        await this.#mountRoot(root);
        this.#markLibraryDirty();
        changed(this, 'roots');
        await this.scan(root);
        return root;
    }

    async removeRoot(root) {
        this.removeAssets(this.assetsOf(root));
        this.roots = this.roots.filter(other => other !== root);
        this.#dirtyRoots.delete(root.id);
        this.#primaryRoots.forget(root);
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
        await Promise.all(this.allRoots.map(root => this.scan(root)));
    }

    async #scanAndIndex(root) {
        const { changed: hasChanged, added } = await scanRoot(this, root);
        await this.#creditAdded(root, added);
        if (hasChanged) changed(this, ['roots', 'assets']);
        this.indexer.enqueue(this.assetsOf(root).filter(asset => asset.needsIndexing));
    }

    async #creditAdded(root, assets) {
        for (const asset of assets) Object.assign(asset, await root.creditsFor(asset));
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
            await trashArtFile(await asset.filePath());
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
            await writeLibrary(this.roots, this.#primaryRoots);
        }
        const dirtyRoots = this.allRoots.filter(root => rootIds.includes(root.id));
        for (const root of dirtyRoots)
            await writeRootAssets(root.id, this.assetsOf(root));
    }
}

export const artLibrary = new ArtLibrary();
