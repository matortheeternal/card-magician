import platform from '../platformAdapter.js';
import CollectionManager from './CollectionManager.js';
import YAMLSerializer from '../../domain/projects/serializers/YAMLSerializer.js';
import { claimBaseName } from '../../domain/projects/cardNamer.js';
import { readFileEntries } from '../fsUtils.js';
import {
    imageEntries, imageStem, isImageFile, readImage, splitFileName, writeImage
} from './collectionImages.js';

const COLLECTIONS_FOLDER = 'custom';
const ITEM_EXTENSION = '.yml';
const FALLBACK_NAME = 'Untitled';

function itemData(item) {
    const data = { ...item };
    delete data.id;
    delete data.name;
    return data;
}

function emptyFiles(baseName) {
    return { baseName, images: new Map() };
}

function itemFileName(baseName) {
    return `${baseName}${ITEM_EXTENSION}`;
}

function itemFileNames(files) {
    return [itemFileName(files.baseName), ...files.images.values()];
}

function staleImages(previous, images) {
    return [...previous.images]
        .filter(([prop, fileName]) => images.get(prop) !== fileName)
        .map(([, fileName]) => fileName);
}

function findImageFile(fileNames, stem) {
    return fileNames.find(fileName =>
        isImageFile(fileName) && splitFileName(fileName).stem === stem);
}

export default class ProjectCollectionManager extends CollectionManager {
    #project = null;
    #collection = [];
    #files = new WeakMap();
    #removedFiles = [];
    #stored = false;

    get project() {
        return this.#project;
    }

    get collection() {
        return this.#collection;
    }

    set collection(value) {
        this.#collection = value;
    }

    get isStored() {
        return this.#stored;
    }

    get folderPath() {
        return platform.getJoinedPath(
            this.#project.folderPath, COLLECTIONS_FOLDER, this.options.name
        );
    }

    async bind(project) {
        await this.flush();
        this.#project = project;
        await this.load();
    }

    async load() {
        this.#collection = [];
        this.#removedFiles = [];
        this.#stored = false;
        if (!this.#project?.folderPath) return;
        const folder = await this.folderPath;
        if (!await platform.checkFolderExists(folder)) return;
        const entries = await readFileEntries(folder);
        const fileNames = entries.map(({ entry }) => entry);
        for (const { entry, path } of entries) {
            if (!entry.endsWith(ITEM_EXTENSION)) continue;
            await this.loadItem(path, splitFileName(entry).stem, fileNames, folder);
        }
        this.#stored = true;
    }

    async loadItem(path, baseName, fileNames, folder) {
        try {
            const data = await YAMLSerializer.load(path) ?? {};
            const item = { ...data, id: baseName, name: baseName };
            const images = await this.loadImages(item, fileNames, folder);
            this.#files.set(item, { baseName, images });
            this.#collection.push(item);
        } catch (error) {
            log('state').warn('Skipped an unreadable collection item', path, error);
        }
    }

    async loadImages(item, fileNames, folder) {
        const images = new Map();
        const entries = imageEntries(item);
        for (const [prop, image] of entries) {
            const stem = imageStem(item.id, prop, entries.length);
            const fileName = findImageFile(fileNames, stem);
            if (!fileName) continue;
            const path = await platform.getJoinedPath(folder, fileName);
            image.imageUrl = await readImage(path);
            images.set(prop, fileName);
        }
        return images;
    }

    usedNames(item) {
        const others = this.#collection.filter(other => other !== item && other.id);
        const reserved = this.options.reservedNames?.() ?? [];
        return [...others.map(other => other.id), ...reserved]
            .map(name => name.toLowerCase());
    }

    claimName(item) {
        return claimBaseName(item.name?.trim() || FALLBACK_NAME, this.usedNames(item));
    }

    create(value) {
        const item = this.options.create(value ?? this.getNextValue());
        item.id = item.name = this.claimName(item);
        this.#collection.push(item);
        this.scheduleSave();
        return item;
    }

    adopt(items) {
        if (!items.length) return [];
        const renames = [];
        for (const item of items) {
            const previousId = item.id;
            item.id = item.name = this.claimName(item);
            for (const [, image] of imageEntries(item)) image.dirty = true;
            this.#collection.push(item);
            if (previousId && previousId !== item.id) renames.push([previousId, item.id]);
        }
        this.scheduleSave();
        return renames;
    }

    remove(item) {
        const files = this.#files.get(item);
        if (files) this.#removedFiles.push(files);
        this.#files.delete(item);
        super.remove(item);
    }

    async write(force = false) {
        if (!this.#project?.folderPath) return;
        const folder = await this.folderPath;
        for (const files of this.#removedFiles.splice(0))
            await this.deleteFiles(folder, itemFileNames(files));
        for (const item of [...this.#collection])
            await this.writeItem(folder, item, force);
        this.#stored = true;
    }

    async writeItem(folder, item, force) {
        const previousId = item.id;
        const known = this.#files.get(item);
        item.id = item.name = this.claimName(item);
        const files = known
            ? await this.moveFiles(folder, known, item)
            : emptyFiles(item.id);
        const itemPath = await platform.getJoinedPath(folder, itemFileName(item.id));
        await YAMLSerializer.save(itemPath, itemData(item));
        const images = await this.writeImages(folder, item, files, force);
        this.#files.set(item, { baseName: item.id, images });
        await this.deleteFiles(folder, staleImages(files, images));
        if (previousId === item.id) return;
        changed(item, 'name');
        await this.options.onRename?.(previousId, item.id);
    }

    async moveFiles(folder, known, item) {
        if (known.baseName === item.id) return known;
        const moved = emptyFiles(item.id);
        await this.moveFile(folder, itemFileName(known.baseName), itemFileName(item.id));
        const imageCount = imageEntries(item).length;
        for (const [prop, fileName] of known.images) {
            const { extension } = splitFileName(fileName);
            const movedName = `${imageStem(item.id, prop, imageCount)}${extension}`;
            await this.moveFile(folder, fileName, movedName);
            moved.images.set(prop, movedName);
        }
        return moved;
    }

    async moveFile(folder, fileName, movedName) {
        const source = await platform.getJoinedPath(folder, fileName);
        if (!await platform.checkFileExists(source)) return;
        await platform.moveFile(source, await platform.getJoinedPath(folder, movedName));
    }

    async writeImages(folder, item, files, force) {
        const images = new Map();
        const entries = imageEntries(item);
        for (const [prop, image] of entries) {
            if (!image.imageUrl) continue;
            const existing = files.images.get(prop);
            const keep = existing && !image.dirty && !force;
            const stem = imageStem(item.id, prop, entries.length);
            images.set(prop, keep ? existing : await writeImage(folder, stem, image));
        }
        return images;
    }

    async deleteFiles(folder, fileNames) {
        for (const fileName of fileNames)
            await platform.rmrf(await platform.getJoinedPath(folder, fileName));
    }
}
