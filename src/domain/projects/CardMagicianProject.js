import platform from '../../shared/platformAdapter.js';
import { clear as clearFileWatchers, watchTextFile } from '../../shared/fileWatcher.js';
import YAMLSerializer from './serializers/YAMLSerializer.js';
import { readFileEntries } from '../../shared/fsUtils.js';
import { getImageSize, loadImage } from '../../shared/imageUtils.js';
import ImageCrop from '../card/ImageCrop.js';
import ImageFieldValue from '../card/ImageFieldValue.js';
import { compareCardOrder, hasSequence, highestSequence } from './cardOrder.js';
import * as progress from '../../ui/systems/progressSystem.js';
import { encodeCanvas } from '../../shared/canvasEncoding.js';
import {
    ensureProjectSkeleton,
    loadProjectSkeleton,
    saveProjectSkeleton
} from './skeleton/projectSkeleton.js';

const YAML_EXTENSION_PATTERN = /\.yml$/i;
const CARD_LOAD_BATCH_SIZE = 64;
const BACK_IMAGE_FILENAME = 'back.png';
const SKELETON_FILENAME = 'skeleton.cmsk';

async function imageToPngBytes(url) {
    const blob = await (await fetch(url)).blob();
    if (blob.type === 'image/png') return await blob.arrayBuffer();
    const img = await loadImage(url);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext('2d').drawImage(img, 0, 0);
    const pngBlob = await encodeCanvas(canvas, 'image/png');
    return await pngBlob.arrayBuffer();
}

const report = createReporter({ unit: 'CardMagicianProject', label: 'Project' });

export default class CardMagicianProject {
    #id = crypto.randomUUID();
    #filePath = '';
    #folderPath = '';
    #cardsFolderPath = '';
    #tagsPath = '';
    #symbolPath = '';
    #backImagePath = '';
    #exportInfoPath = '';
    #skeletonPath = '';
    #nextSequence = 1;

    constructor(data = {}) {
        Object.assign(this, {
            ...data,
            cards: [],
            exportInfo: {},
            skeleton: null,
        });
        delete this.defaultBackImage;
        if (!(this.backImage instanceof ImageFieldValue))
            this.backImage = new ImageFieldValue();
        this.export ??= this.defaultExportConfig;
    }

    /**
     * Loads a project from the file found at the provided file path.
     *
     * @param {string} filePath
     * @returns {CardMagicianProject}
     */
    static async load(filePath) {
        const data = await YAMLSerializer.load(filePath);
        const project = new this(data);
        await project.setFilePath(filePath);
        await project.prepareForCards();
        const entries = await readFileEntries(project.cardsFolderPath);
        await project.loadCards(entries);
        await project.loadCardFiles(entries);
        await project.loadSymbol();
        await project.loadBackImage();
        await project.loadExportInfo();
        await project.loadSkeleton();
        await project.afterLoad();
        return project;
    }

    /**
     * @returns {object}
     */
    get defaultExportConfig() {
        return { CardImagesExporter: {} };
    }

    /**
     * @returns {string}
     */
    get tagsPath() {
        return this.#tagsPath;
    }

    /**
     * @returns {string}
     */
    get symbolPath() {
        return this.#symbolPath;
    }

    /**
     * @returns {string}
     */
    get backImagePath() {
        return this.#backImagePath;
    }

    /**
     * Returns the project's custom card back image URL when set, falling back
     * to the active game's default back image.
     *
     * @returns {string|null}
     */
    get backImageUrl() {
        return this.backImage?.imageUrl || window.activeGame?.defaultBackImage || null;
    }

    /**
     * @returns {string}
     */
    get exportInfoPath() {
        return this.#exportInfoPath;
    }

    /**
     * @returns {string}
     */
    get skeletonPath() {
        return this.#skeletonPath;
    }

    /**
     * @returns {string}
     */
    get cardsFolderPath() {
        return this.#cardsFolderPath;
    }

    /**
     * @returns {string}
     */
    get folderPath() {
        return this.#folderPath;
    }

    /**
     * @returns {string}
     */
    get id() {
        return this.#id;
    }

    /**
     * @returns {string}
     */
    get filePath() {
        return this.#filePath;
    }

    /**
     * Sets the project's file path and all paths that derive from it. Updates
     * resource mounts so `/project` resolves to the project folder.
     *
     * @param {string} value
     * @returns {Promise<void>}
     */
    async setFilePath(value) {
        if (window.activeProject === this) clearFileWatchers();
        this.#filePath = value;
        this.#folderPath = await platform.getParentPath(value);
        this.#cardsFolderPath = await platform.getJoinedPath(this.folderPath, 'cards');
        this.#tagsPath = await platform.getJoinedPath(this.folderPath, 'tags.yml');
        this.#symbolPath = await platform.getJoinedPath(this.folderPath, 'symbol.svg');
        this.#backImagePath = await platform.getJoinedPath(
            this.folderPath, BACK_IMAGE_FILENAME
        );
        this.#exportInfoPath = await platform.getJoinedPath(
            this.folderPath, 'dist', 'exports.json'
        );
        this.#skeletonPath = await platform.getJoinedPath(
            this.folderPath, SKELETON_FILENAME
        );
        await platform.createDirectory(this.#folderPath);
        await platform.unmount('/project');
        await platform.mount('/project', this.#folderPath);
        if (window.activeProject === this) await this.watchFiles();
    }

    /**
     * @abstact
     * @param {string} filePath
     * @returns {Promise<CardMagicianCard>}
     */
    async loadCard(filePath) {
        throw new Error('Not implemented');
    }

    async loadCards(entries) {
        entries ??= await readFileEntries(this.cardsFolderPath);
        const files = entries.filter(({ entry }) => YAML_EXTENSION_PATTERN.test(entry));
        for (let start = 0; start < files.length; start += CARD_LOAD_BATCH_SIZE) {
            const batch = files.slice(start, start + CARD_LOAD_BATCH_SIZE);
            const loads = batch.map(({ entry, path }) => this.tryLoadCard(path, {
                baseName: entry.replace(YAML_EXTENSION_PATTERN, '') || entry,
                projectCardCount: files.length
            }));
            const cards = await Promise.all(loads);
            this.cards.push(...cards.filter(Boolean));
        }
        this.orderLoadedCards();
    }

    async tryLoadCard(filePath, options) {
        try {
            return await this.loadCard(filePath, options);
        } catch (error) {
            report('loadCard', error, [filePath]);
            log('state').error(`Failed to load card file ${filePath}`);
        }
    }

    orderLoadedCards() {
        this.cards.sort(compareCardOrder);
        this.#nextSequence = highestSequence(this.cards) + 1;
        for (const card of this.cards) this.numberCardIfMissing(card);
    }

    numberCard(card) {
        card.sequence = this.#nextSequence++;
    }

    numberCardIfMissing(card) {
        if (hasSequence(card)) return;
        this.numberCard(card);
    }

    async getFilesByName(entries) {
        entries ??= await readFileEntries(this.cardsFolderPath);
        return new Map(entries.map(({ entry, path }) => [entry.toLowerCase(), path]));
    }

    async loadCardFiles(entries) {
        const filesByName = await this.getFilesByName(entries);
        for (let start = 0; start < this.cards.length; start += CARD_LOAD_BATCH_SIZE) {
            const batch = this.cards.slice(start, start + CARD_LOAD_BATCH_SIZE);
            await Promise.all(batch.map(card => card.loadFiles(filesByName)));
        }
    }

    async loadExportInfo() {
        this.exportInfo = {};
        const exists = await platform.checkFileExists(this.exportInfoPath);
        if (!exists) return;
        const text = await platform.readFile(this.exportInfoPath);
        this.exportInfo = JSON.parse(text);
    }

    getImageExport(card, faceKey = 'front') {
        const cardInfo = this.exportInfo[card.baseName];
        if (!cardInfo) return {};
        return cardInfo.imageExports[faceKey];
    }

    trackExport(card, faceKey, filePath, hash) {
        const cardExportInfo = activeProject.exportInfo[card.baseName] ||= {};
        cardExportInfo.imageExports ||= {};
        cardExportInfo.imageExports[faceKey] = { filePath, hash };
    }

    async loadSymbol() {
        if (await platform.checkFileExists(this.symbolPath))
            this.updateSymbol(await platform.readFile(this.symbolPath));
    }

    async loadBackImage() {
        if (!this.backImagePath || !await platform.checkFileExists(this.backImagePath)) {
            this.backImage = new ImageFieldValue();
            return;
        }
        const url = `/project/${BACK_IMAGE_FILENAME}`;
        const { width, height } = await getImageSize(url);
        this.backImage = new ImageFieldValue(
            url, width, height, new ImageCrop(width, height)
        );
    }

    async loadSkeleton() {
        this.skeleton = await loadProjectSkeleton(this.skeletonPath, activeGame.Card);
    }

    async saveSkeleton() {
        await saveProjectSkeleton(this.skeletonPath, this.skeleton);
    }

    async setSkeleton(skeleton) {
        this.skeleton = skeleton;
        await this.saveSkeleton();
        changed(this, 'skeleton');
    }

    ensureSkeleton() {
        return ensureProjectSkeleton(this);
    }

    updateSymbol(source) {
        if (source === this.symbol) return;
        const document = new DOMParser().parseFromString(source, 'image/svg+xml');
        if (document.querySelector('parsererror')
            || document.documentElement?.localName !== 'svg') return;
        this.symbol = source;
        changed(this, 'symbol');
    }

    async watchFiles({ initial = false } = {}) {
        if (!this.symbolPath) return;
        try {
            await watchTextFile(this.symbolPath, source => this.updateSymbol(source), {
                initial
            });
        } catch (error) {
            report('watchSymbol', error, [this.symbolPath]);
        }
    }

    async saveExportInfo() {
        const text = JSON.stringify(this.exportInfo, null, 2);
        await platform.writeFile(this.exportInfoPath, text);
    }

    async saveCards(withImages = true) {
        for (const card of this.cards) {
            await card.save(withImages);
            progress.increment();
        }
    }

    async saveSymbol() {
        if (!this.symbol?.length) return;
        await platform.writeFile(this.symbolPath, this.symbol);
    }

    async saveBackImage(force = false) {
        if (!this.backImagePath) return;
        if (!this.backImage?.imageUrl) {
            if (await platform.checkFileExists(this.backImagePath))
                await platform.rmrf(this.backImagePath);
            return;
        }
        if (!this.backImage.dirty && !force) return;
        const data = await imageToPngBytes(this.backImage.imageUrl);
        await platform.writeBinaryFile(this.backImagePath, data);
        delete this.backImage.dirty;
    }

    /**
     * Whether editSetSymbol() can work on the current platform. Subclasses that
     * edit the symbol another way should override both members together.
     *
     * @returns {boolean} True when the set symbol edit action should be offered.
     */
    get canEditSetSymbol() {
        return platform.canOpenFilesExternally;
    }

    async editSetSymbol() {
        if (!this.symbolPath) {
            await dialog.alert('You must save the project first.');
            return;
        }
        await platform.sysopen(this.symbolPath);
    }

    async save() {
        await this.saveBackImage();
        const data = Object.assign({}, this);
        delete data.cards;
        delete data.symbol;
        delete data.backImage;
        delete data.exportInfo;
        delete data.skeleton;
        await YAMLSerializer.save(this.filePath, data);
    }

    async saveAll(filePath) {
        progress.setStatus('Preparing cards');
        progress.setStatus('Saving cards');
        progress.setRemaining(this.cards.length + 1);
        await this.saveCards(true);
        progress.setStatus('Saving set symbol');
        await this.saveSymbol();
        await this.saveBackImage(true);
        await this.saveSkeleton();
        progress.setStatus('Saving project file');
        await this.save();
        progress.increment();
        progress.setStatus('Remounting project');
        await this.setFilePath(filePath);
    }

    async prepareForCards() {}

    async afterLoad() {}

    afterCardsChanged() {}
}

window.CardMagicianProject = CardMagicianProject;
