import { loadTextFile } from '../../shared/fsUtils.js';
import { initializeFields } from '../../ui/systems/fieldSystem.js';

export default class CardMagicianExporter {
    /**
     * Aborted when the user cancels the export. Assigned before prepare() is
     * invoked; null when the export cannot be cancelled. Exporters that do long
     * work before yielding an output can call signal?.throwIfAborted() to stop
     * early. Exporters that ignore it are stopped between outputs.
     *
     * @type {AbortSignal|null}
     */
    signal = null;

    /**
     * The cards to export when this export is one part of a larger one, such
     * as a part rendered in another window. Assigned before prepare() is
     * invoked; null when the export covers the cards the user selected.
     *
     * @type {Array<CardMagicianCard>|null}
     */
    exportCards = null;

    /**
     * Whether this export saves the outputs an export has once rather than
     * once per card, such as a card back image. When an export is split into
     * parts, only its first part does. Assigned before prepare() is invoked.
     *
     * @type {boolean}
     */
    savesSharedOutputs = true;

    /**
     * Returns the option field definitions for this exporter.
     *
     * @abstract
     * @returns {Array<Field>}
     */
    static get options() {
        return [];
    }

    /**
     * @param {ExporterConfig} config - Exporter option values.
     * @param {ExporterMetadata} metadata - Exporter identity and location.
     */
    constructor(config, metadata) {
        /** @type {ExporterConfig} */
        this.config = Object.assign(this.defaultConfig, config || {});
        this.metadata = metadata;
    }

    get id() {
        return this.metadata.id;
    }

    get folder() {
        return this.metadata.folder || this.metadata.id;
    }

    get version() {
        return this.metadata.version;
    }

    get dependencies() {
        return this.metadata.dependencies || [];
    }

    get exporterPath() {
        return this.metadata.path;
    }

    get defaultConfig() {
        return initializeFields(this.constructor.options);
    }

    /**
     * Returns a path for a file in this module's folder.
     *
     * @param {string} localPath - Path relative to the module's directory.
     * @returns {string} - Fully qualified path for the file.
     */
    resolvePath(localPath) {
        return [this.exporterPath, localPath].join('/');
    }

    /**
     * Returns a path for a file in this module's assets folder.
     *
     * @param {string} assetPath - Path relative to the module's `assets` directory.
     * @returns {string} - Fully qualified path for the asset.
     */
    resolveAsset(assetPath) {
        return [this.exporterPath, 'assets', assetPath].join('/');
    }

    /**
     * Loads a text file from inside the module folder.
     *
     * @async
     * @param {string} localPath - Path relative to the module root.
     * @returns {Promise<string>} Resolves with the file's text content.
     */
    async loadFile(localPath) {
        return await loadTextFile(this.resolvePath(localPath));
    }

    /**
     * Invoked once before transforms and manifest access.
     *
     * @returns {Promise<void>}
     */
    async prepare() {}

    /**
     * Invoked with each artifact output from exporters this exporter depends on.
     *
     * @template {ExportArtifact} T
     * @param {T} artifact
     * @yields {Promise<OutputItem>}
     */
    async *transform(artifact) {}

    /**
     * Asynchronously generates outputs to write to disk or pass to later exporters.
     *
     * @yields {Promise<OutputItem>}
     */
    async *produce() {}

    /**
     * @abstract
     * Returns the number of distinct artifacts this exporter will output given
     * a number of artifacts that will be passed to its transform function.
     * @param {number} inputCount
     * @returns {number}
     */
    getOutputCount(inputCount) {
        return 0;
    }
}

window.CardMagicianExporter = CardMagicianExporter;

/**
 * @typedef OutputItem
 *
 * @property {string} filePath
 *  Relative file path to write the artifact to.
 * @property {ExportArtifact} artifact
 *  Artifact object to write to disk.
 */
