import platform from '../platformAdapter.js';
import CollectionManager from './CollectionManager.js';
import YAMLSerializer from '../../domain/projects/serializers/YAMLSerializer.js';
import {
    loadCollectionImages, removeUnusedImages, writeCollectionImages
} from './collectionImages.js';

const COLLECTIONS_FOLDER = 'custom';

export default class ProjectCollectionManager extends CollectionManager {
    #project = null;
    #collection = [];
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
        return platform.getJoinedPath(this.#project.folderPath, COLLECTIONS_FOLDER);
    }

    get path() {
        return this.folderPath.then(folder =>
            platform.getJoinedPath(folder, `${this.options.name}.yml`));
    }

    get imagesPath() {
        return this.folderPath.then(folder =>
            platform.getJoinedPath(folder, this.options.name));
    }

    async bind(project) {
        await this.flush();
        this.#project = project;
        await this.load();
    }

    async load() {
        this.#collection = [];
        this.#stored = false;
        if (!this.#project?.folderPath) return;
        const filePath = await this.path;
        if (!await platform.checkFileExists(filePath)) return;
        const items = await YAMLSerializer.load(filePath) ?? [];
        await loadCollectionImages(await this.imagesPath, items);
        this.#collection = items;
        this.#stored = true;
    }

    async write(force = false) {
        if (!this.#project?.folderPath) return;
        const imagesPath = await this.imagesPath;
        const files = await writeCollectionImages(imagesPath, this.collection, force);
        await YAMLSerializer.save(await this.path, this.collection);
        this.#stored = true;
        await removeUnusedImages(imagesPath, files);
    }
}
