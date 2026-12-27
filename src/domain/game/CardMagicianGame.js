import { watchFile } from '../../shared/fileWatcher.js';
import platform from '../../shared/platformAdapter.js';
import { loadTextFile } from '../../shared/fsUtils.js';
import SerializerAdapter from '../projects/adapters/SerializerAdapter.js';
import {
    registerAdapter,
    registerBinaryAdapter
} from '../projects/adapters/adapterRegistry.js';
import { initializeFields } from '../../ui/systems/fieldSystem.js';
import { registerModal } from '../../ui/modals/modalManager.js';
import { registerSettings } from '../../ui/settings/settingsRegistry.js';
import { loadFont } from '../template/dynamicFontLoader.js';
import hljs from 'highlight.js';
import * as styleManager from '../../ui/systems/styleManager.js';
import { manageCollection, manageProjectCollection } from '../../shared/storageUtils.js';
import StatisticsRegistry from '../statistics/StatisticsRegistry.js';
import { getCardskin, getCardskins } from '../cardskins/cardskinRegistry.js';

const POKER_PRINT_SIZE = Object.freeze({ width: 63.5, height: 88.9 });
const CSS_PIXELS_PER_MILLIMETRE = 96 / 25.4;

/** @type {typeof platform & { watchFile: typeof watchFile }} */
const gamePlatform = Object.assign(Object.create(platform), { watchFile });

export default class CardMagicianGame {
    #inspections = new Map();

    /**
     * @param {GameMetadata} metadata - Metadata loaded and parsed from game.json.
     */
    constructor(metadata) {
        this.gamePath = metadata.path;
        this.id = metadata.id;
        this.version = metadata.version;
        /** @type {string} */
        this.name = this.gamePath.split('/').pop();
        /** @type {CardMagicianCardConstructor} */
        this.Card = window.CardMagicianCard;
        /** @type {CardMagicianProjectConstructor} */
        this.Project = CardMagicianProject;
        this.statistics = new StatisticsRegistry();
    }

    initializeCardFace(face) {}

    get platform() {
        return gamePlatform;
    }

    /**
     * Returns a path for a file in this game's folder.
     *
     * @param {string} localPath - Path relative to the game's directory.
     * @returns {string} - Fully qualified path for the file.
     */
    resolvePath(localPath) {
        return [this.gamePath, localPath].join('/');
    }

    /**
     * Returns a path for a file in this game's assets folder.
     *
     * @param {string} assetPath - Path relative to the game's `assets` directory.
     * @returns {string} - Fully qualified path for the asset.
     */
    resolveAsset(assetPath) {
        return [this.gamePath, 'assets', assetPath].join('/');
    }

    /**
     * Loads a text file from inside the game folder.
     *
     * @async
     * @param {string} localPath - Path relative to the module root.
     * @returns {Promise<string>} Resolves with the file's text content.
     */
    async loadFile(localPath) {
        return loadTextFile(this.resolvePath(localPath));
    }

    /**
     * Loads a font file from this game's folder and registers it.
     *
     * @async
     * @param {string} fontName - Name to register the loaded font under.
     * @param {string} localPath - Path inside the module's /assets folder.
     * @param {object} [descriptors] - Optional @font-face metric overrides
     *   (ascentOverride, descentOverride, lineGapOverride).
     * @returns {Promise<void>}
     */
    async loadFont(fontName, localPath, descriptors) {
        await loadFont(fontName, this.resolveAsset(localPath), descriptors);
    }

    /**
     * Returns this game's card image importer, which maps the records the
     * card reader reads from card images to this game's cards. Card image
     * import is offered only for games that provide one. A card its mapRecords
     * returns may carry `images`, PNG bytes by field path (such as
     * `front.artImage`), which become image fields before buildCard.
     *
     * @returns {object|null} The importer, or null when the game has none.
     */
    get cardImageImporter() {
        return null;
    }

    /**
     * Returns the id of the default template to use with this game.
     *
     * @abstract
     * @returns {string|undefined}
     */
    get defaultTemplateId() {
        return undefined;
    };

    /**
     * Returns the dot-separated path on a new card where an image becomes the
     * card's artwork, such as `front.artImage`. Card Magician uses it to make
     * cards from images dropped on the card list or chosen in the art library.
     * New cards use the automatic template, and the model holding the artwork
     * also receives the credit from `artCreditFields`.
     *
     * @returns {string|null}
     *   The artwork path, or null when this game cannot make cards from images.
     */
    get artFieldPath() {
        return null;
    }

    /**
     * Returns the field values that credit the creator of an image used as card
     * art. They are applied to the model holding the art field when an image
     * from the art library is chosen, and only to fields that are blank, so a
     * credit the user entered is never replaced.
     *
     * @param {ImageSource} source - Where the image came from, including its artist.
     * @returns {Object<string, string>}
     *   Field IDs mapped to the values to apply. Blank values are skipped.
     */
    artCreditFields(source) {
        return {};
    }

    /**
     * Returns field values for the front face of a card made from an image in
     * the art library, derived from the image's tags. They are applied before
     * the artwork is placed, so a game can preselect values such as card types,
     * costs, or rarity. These cards use the automatic template, which can then
     * match the face's type line.
     *
     * @param {string[]} tags - The image's art library tags, in lowercase.
     * @returns {Object<string, any>}
     *   Face field IDs mapped to values. Empty when the tags imply nothing.
     */
    artCardFace(tags) {
        return {};
    }

    /**
     * Returns the query that starts a search for a card's artwork. Card Magician
     * runs it in the Art workspace's Discover view when the user chooses to
     * discover art from an art field. The query uses Discover's search syntax,
     * such as `"Quoted description" t:creature`.
     *
     * @param {object} model - The model holding the art field, such as a card face.
     * @returns {string}
     *   The search query. Empty opens Discover without searching.
     */
    artSearchQuery(model) {
        return '';
    }

    /**
     * Returns the physical trim size of this game's cards, used when producing
     * printable output. Defaults to poker size.
     *
     * @returns {PrintSize} Card width and height in millimetres.
     */
    get printSize() {
        return POKER_PRINT_SIZE;
    }

    /**
     * Returns the size of this game's cards as rendered, before any export
     * scale. Exporters use it for images that aren't rendered from a card, such
     * as the card back. Defaults to the print size at 96 CSS pixels per inch.
     *
     * @returns {CardSize} Card width and height in CSS pixels.
     */
    get cardSize() {
        const { width, height } = this.printSize;
        return {
            width: Math.round(width * CSS_PIXELS_PER_MILLIMETRE),
            height: Math.round(height * CSS_PIXELS_PER_MILLIMETRE)
        };
    }

    /**
     * Returns the URL path to this game's default card back image, or null
     * when the game does not provide one.
     *
     * @returns {string|null}
     */
    get defaultBackImage() {
        return null;
    }

    /**
     * Returns all column definitions this game.
     *
     * @abstract
     * @returns {Array<Column>}
     */
    get columns() { return []; }

    /**
     * Pages offered by the Statistics workspace, in the order of its page toggle.
     * The workspace shows the first page initially and offers a toggle only when
     * more than one page is provided.
     *
     * A page element may implement `describeScope(context)`, returning text shown
     * above the page, `updateContext(context)`, which receives the workspace's
     * StatisticsContext, or undefined before a project is open, whenever the page
     * is shown and whenever the context is rebuilt while the page is visible, and
     * `openCard(card)`, called when the user activates a card from the selection
     * panel that does not belong to the open project.
     *
     * @returns {Array<StatisticsPage>}
     *   Pages naming registered custom elements, or an empty array when the game
     *   does not provide statistics.
     */
    get statisticsPages() { return []; }

    /**
     * Optional custom element tag name rendered below the card properties in
     * the display card pane. When present, the element receives the selected
     * card through its `card` property whenever the active card changes.
     *
     * @returns {string|null}
     */
    get cardDisplayComponent() { return null; }

    /**
     * Folders of downloaded data that this game keeps in the application data
     * folder. Storage settings lists each one with its disk usage and a Clear
     * button, so the game must download the data again when it is missing.
     *
     * @returns {Array<CacheLocation>}
     *   Locations whose path segments are relative to the application data folder.
     */
    get cacheLocations() { return []; }

    /**
     * Registers a SerializerAdapter constructed by a passed factory
     * function with the adapter registry, allowing it to be used when
     * loading and saving set files.
     *
     * @param {function(SerializerAdapter)} factory
     * @param {boolean} [asBinaryAdapter=false]
     * @returns {object}
     */
    addSerializerAdapter(factory, asBinaryAdapter = false) {
        const register = asBinaryAdapter
            ? registerBinaryAdapter
            : registerAdapter;
        register(factory(SerializerAdapter));
    }

    /**
     * Creates a manager for a collection persisted as YAML on disk.
     * Await load() before accessing items. Manager mutations schedule debounced
     * saves; direct item edits require scheduleSave(). Await flush() to finish
     * pending writes.
     *
     * @param {CollectionOptions} options - Persistence and item callbacks.
     * @returns {CollectionManager}
     *   A new manager whose collection has not yet been loaded.
     */
    manageCollection(options) {
        return manageCollection(options);
    }

    /**
     * Creates a manager for a collection stored with a project, in
     * custom/<options.name>.yml beside the cards folder, with its images saved as
     * files in custom/<options.name>/. bind() switches the manager to a project and
     * loads that project's items, after saving pending changes to the previous one.
     * A project without a folder keeps its items in memory until it is saved.
     *
     * @param {CollectionOptions} options - Item callbacks and the collection name.
     * @returns {ProjectCollectionManager} A new manager bound to no project.
     */
    manageProjectCollection(options) {
        return manageProjectCollection(options);
    }

    /**
     * Returns an installed cardskin. A cardskin's files mirror the assets folders
     * of the cardparts it restyles: `<cardpart id>/<asset path>`.
     *
     * @param {string} id - The cardskin's extension ID.
     * @returns {Cardskin|undefined} The cardskin, or undefined when no installed
     * cardskin has the ID.
     */
    getCardskin(id) {
        return getCardskin(id);
    }

    /**
     * The installed cardskins made for this game, in no particular order.
     *
     * @type {Cardskin[]}
     */
    get cardskins() {
        return getCardskins().filter(cardskin => cardskin.gameId === this.id);
    }

    /**
     * This function gets called when a user attempts to filter a set of cards.
     * Return an array of cards that match the query. For filter engine, consider
     * using sigil-sifter.
     *
     * @param {Array<card>} cards
     * @param {string} query
     * @returns {Array<card>}
     */
    filter(cards, query) {}

    /**
     * Initializes a set of fields on a passed object and returns a reference to the
     * object. When no object is passed, it creates a new object.
     *
     * @param fields
     * @param {object=} obj
     * @returns {object}
     */
    initializeFields(fields, obj = {}) {
        return initializeFields(fields, obj);
    }

    /**
     * Registers a modal with the modal manager. Every game should register a
     * set info modal.
     *
     * @param {Modal} ModalClass
     */
    registerModal(ModalClass) {
        registerModal(ModalClass);
    }

    /**
     * Registers a settings tab in the settings modal. Every game should register a
     * project details settings tab.
     *
     * @param {CardMagicianSettings} SettingsClass
     */
    registerSettings(SettingsClass) {
        registerSettings(SettingsClass);
    }

    /**
     * Registers an inspection definition for this game. Inspections are listed on
     * the game's inspection settings page in registration order.
     *
     * @param {Inspection} inspection - Game-specific inspection metadata.
     * @returns {void}
     * @throws {Error} When an inspection with the same id is already registered.
     */
    registerInspection(inspection) {
        if (this.#inspections.has(inspection.id))
            throw new Error(`Duplicate inspection "${inspection.id}" for ${this.id}.`);
        this.#inspections.set(inspection.id, inspection);
    }

    /**
     * Returns the inspections registered for this game.
     *
     * @returns {Array<Inspection>} Inspections in registration order.
     */
    get inspections() {
        return Array.from(this.#inspections.values());
    }

    registerLanguage(languageName, language, css) {
        hljs.registerLanguage(languageName, language);
        styleManager.addStyle(`language-${languageName}`, css);
        return function update(updatedLanguage) {
            hljs.unregisterLanguage(languageName);
            hljs.registerLanguage(languageName, updatedLanguage);
        };
    }
}

window.CardMagicianGame = CardMagicianGame;
