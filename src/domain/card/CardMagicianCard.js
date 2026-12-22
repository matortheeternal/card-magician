import platform from '../../shared/platformAdapter.js';
import YAMLSerializer from '../projects/serializers/YAMLSerializer.js';
import { updateBaseName } from '../projects/cardNamer.js';
import CardFiles from './CardFiles.js';
import ImageFieldValue from './ImageFieldValue.js';
import { waitForImageRetention } from './imageRetention.js';
import { writeImageFile } from '../artLibrary/sharedArtFiles.js';
import * as progress from '../../ui/systems/progressSystem.js';
import { initializeFields } from '../../ui/systems/fieldSystem.js';
import ResolvedCard from './resolved/ResolvedCard.js';

function loadedValue(data, field) {
    if (Object.hasOwn(field, 'load')) return field.load(data);
    return data[field.id];
}

export default class CardMagicianCard {
    #baseName;

    constructor(cardData = {}) {
        Object.assign(this, cardData);
        Object.defineProperty(this, 'files', {
            value: new CardFiles(this, this.fileDefinitions),
            enumerable: false,
            configurable: true,
        });
    }

    static async load(filePath, baseName) {
        const data = await YAMLSerializer.load(filePath);
        const projectCard = new this(data);
        await projectCard.setDataPath(filePath, baseName);
        return projectCard;
    }

    async setDataPath(filePath, baseName) {
        baseName ??= (await platform.getPathParts(filePath)).stem;
        await this.files.set('data', filePath);
        this.baseName = baseName;
    }

    get fileDefinitions() {
        return [
            new window.CardFileDefinition('data', { extension: '.yml' })
        ];
    }

    get baseName() {
        return this.#baseName;
    }

    set baseName(value) {
        this.#baseName = value;
    }

    /**
     * @abstract
     * @returns {string}
     */
    get name() {
        throw new Error('Not implemented');
    }

    static get cardFacts() {
        return {};
    }

    static get faceFacts() {
        return {};
    }

    resolveLazily() {
        return new ResolvedCard(this).proxy;
    }

    resolve() {
        return new ResolvedCard(this).materialize();
    }

    faceModel(data, key, parent, fields) {
        const model = { ...data, id: key, parent: () => parent };
        for (const field of fields) {
            if (!Object.hasOwn(data, field.id)) continue;
            model[field.id] = loadedValue(data, field);
        }
        initializeFields(fields, model);
        activeGame.initializeCardFace(model);
        return model;
    }

    async loadFiles(filesByName) {
        await this.files.load(filesByName);
    }

    async renameFiles() {
        for (const [key] of this.files.entries)
            await this.files.moveToCanonicalPath(key);
    }

    async deleteFiles() {
        for (const [key] of this.files.entries)
            await this.files.remove(key);
    }

    async removeClearedImages() {
        for (const [key, field] of this.files.fields) {
            if (field.constructor !== ImageFieldValue) continue;
            if (!field?.imageUrl && this.files.has(key))
                await this.files.remove(key);
        }
    }

    async saveImage(key, image) {
        const data = await image.loadImageData();
        const def = this.files.resolveDefinition(key);
        const extension = def.extensionForData?.(data);
        const filePath = await this.files.getCanonicalPath(key, extension);
        const oldPath = this.files.get(key);
        await writeImageFile(filePath, data);
        if (oldPath && oldPath !== filePath) await platform.rmrf(oldPath);
        await this.files.set(key, filePath);
        delete image.dirty;
    }

    async saveImages(saveAll = false) {
        for (const [key, image] of this.files.fields) {
            if (image.constructor !== ImageFieldValue) continue;
            if (!image?.imageUrl || !image.dirty && !saveAll) continue;
            await this.saveImage(key, image);
        }
    }

    async saveData() {
        const filePath = await platform.getJoinedPath(
            window.activeProject.cardsFolderPath,
            `${this.baseName}.yml`
        );
        await YAMLSerializer.save(filePath, this);
        await this.files.set('data', filePath);
    }

    async save(saveAll = false) {
        await waitForImageRetention(this);
        if (!window.activeProject.cardsFolderPath) return;
        window.activeProject.numberCardIfMissing(this);
        updateBaseName(this);
        progress.setOperation(`Saving card ${this.baseName}`);
        await this.removeClearedImages();
        await this.renameFiles();
        await this.saveData();
        await this.saveImages(saveAll);
    }
}

window.CardMagicianCard = CardMagicianCard;
