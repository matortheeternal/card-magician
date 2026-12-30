import { getExtensionDirectory } from '../../shared/extensionManager.js';
import { loadFont } from './dynamicFontLoader.js';
import {
    colorizeOp,
    colorVariationMaskOp,
    combineBlendOp,
    linearBlendOp,
    makeTransparentOp,
    maskBlendColorOp,
    maskBlendOp,
    maskColorOp,
    maskImageOp
} from '../graphics/compositeOperations.js';
import DOMPurify from 'dompurify';
import { escapeHTML, esc } from '../../shared/htmlUtils.js';
import { watch } from '../../shared/reactivity.js';
import SerialCallback from './SerialCallback.js';

export default class CardMagicianModule {
    #watchers = [];
    #fields;
    #options;

    /**
     * @param {CardFace} card - The card face this module is associated with.
     * @param {string} modulePath - Module identifier relative to cardparts/.
     * @param {MountedDirectory} [directory] - Directory containing the module.
     */
    constructor(card, modulePath, directory) {
        this.card = card;
        this.modulePath = modulePath;
        this.directory = directory ?? getExtensionDirectory()
            .child(`cardparts/${modulePath}`);
        this.name = modulePath.split('/').pop();
        this.containerName = this.name;
    }

    /**
     * Metadata from the module's module.json, assigned when the module is
     * registered for the active game.
     *
     * @type {object}
     */
    static moduleMetadata;

    /**
     * Returns the module container names this module can render into: its own
     * name first, followed by the names of the modules it extends. A template
     * can use an extended module's name to let this module render there with
     * that module's styling.
     *
     * @returns {Set<string>}
     */
    static get containerNames() {
        const names = new Set();
        let Module = this;
        while (Module !== CardMagicianModule) {
            names.add(Module.moduleMetadata.id.split('/').pop());
            Module = Object.getPrototypeOf(Module);
        }
        return names;
    }

    dispose() {
        this.#watchers.forEach(unwatch => unwatch());
        this.#watchers.length = 0;
    }

    /**
     * Invokes callback whenever the specified object properties are reported to
     * have changed via changed(). When the callback returns a promise, the card
     * face waits for it before it reports that it has finished rendering, and
     * changes reported before it settles are combined into a single call made
     * after it settles, so an earlier call never finishes after a later one.
     *
     * @param {object} obj - The object to watch for changes.
     * @param {string|string[]|null} keysArg - The key or keys to watch. Passing null
     * or empty string indicates to watch all properties.
     * @param {function} callback - The callback function to execute when a change
     * is reported.
     * @returns {{remove(): void}}
     */
    watch(obj, keysArg, callback) {
        const serial = new SerialCallback(callback);
        const unwatch = watch(obj, keysArg, diff => this.#trackWork(serial.call(diff)));
        this.#watchers.push(unwatch);
        return {
            remove: () => {
                const index = this.#watchers.indexOf(unwatch);
                this.#watchers.splice(index, 1);
                unwatch();
            }
        };
    }

    #trackWork(result) {
        if (result instanceof Promise) this.card.pendingWork?.track(result);
    }

    /**
     * Returns a path for a file in this module's folder.
     *
     * @param {string} localPath - Path relative to the module's directory.
     * @returns {string} - Fully qualified path for the file.
     */
    resolvePath(localPath) {
        return this.directory.url(localPath);
    }

    /**
     * Returns a path for a file in this module's assets folder. An asset the
     * module does not include resolves to the nearest module it extends that
     * does, so extended modules share the assets of the modules they extend.
     *
     * @param {string} assetPath - Path relative to the module's `assets` directory.
     * @returns {string} - Fully qualified path for the asset.
     */
    resolveAsset(assetPath) {
        const Owner = this.constructor.assetOwner(assetPath);
        const directory = Owner?.moduleDirectory ?? this.directory;
        return directory.url(`assets/${assetPath}`);
    }

    /**
     * Loads a text file from inside the module folder.
     * The file is cached on first read.
     *
     * @async
     * @param {string} localPath - Path relative to the module root.
     * @returns {Promise<string>} Resolves with the file's text content.
     */
    async loadFile(localPath) {
        return this.directory.readText(localPath);
    }

    /**
     * Tints an image using a color mask.
     *
     * @async
     * @param {ImageOp|string} source - The source image.
     * @param {HexColor} color - Hex color string (e.g. "#ff00aa").
     * @returns {ImageOp} A deferred image operation.
     */
    maskColor(source, color) {
        return maskColorOp(source, color);
    }

    /**
     * Recolors an image with a single color while keeping its shading. Each
     * pixel's brightness is applied to the color, and the mask's red channel
     * sets how strongly that recolored pixel replaces the original: white
     * recolors fully, black keeps the original, and greys blend between them.
     * Transparency is preserved.
     *
     * @param {ImageOp|string} source - The source image.
     * @param {ImageOp|string} mask - The mask image controlling recolor strength.
     * @param {HexColor} color - Hex color string (e.g. "#ff00aa").
     * @returns {ImageOp} A deferred image operation.
     */
    colorize(source, mask, color) {
        return colorizeOp(source, mask, color);
    }

    /**
     * Builds a greyscale mask from five variants of the same image, such as the
     * same frame in five colors. Pixels that differ most between the variants
     * are white, pixels that are the same in every variant are the minimum grey,
     * and other pixels are grey in proportion to how much they differ. The
     * variants are compared at the size of the first one.
     *
     * @param {Array<ImageOp|string>} variants - Exactly five image variants.
     * @param {number} minimum - The darkest mask value, from 0 to 1.
     * @returns {ImageOp} A deferred image operation.
     */
    colorVariationMask(variants, minimum) {
        return colorVariationMaskOp(...variants, minimum);
    }

    /**
     * Applies an alpha mask image to another image.
     *
     * @param {ImageOp|string} source - The source image.
     * @param {ImageOp|string} mask - The mask image.
     * @returns {ImageOp} A deferred image operation.
     */
    maskImage(source, mask) {
        return maskImageOp(source, mask);
    }

    /**
     * Blends two images using a pixel-level blending mode.
     *
     * @param {ImageOp|string} imgA - The first image.
     * @param {ImageOp|string} imgB - The second image.
     * @param {BlendMode} [mode='symmetricOverlay'] - Name of the blend mode to use.
     * @returns {ImageOp} A deferred image operation.
     */
    combineBlend(imgA, imgB, mode = 'symmetricOverlay') {
        return combineBlendOp(imgA, imgB, mode);
    }

    /**
     * Blends two images using a linear gradient between two points.
     *
     * @param {ImageOp|string} imgA - First image.
     * @param {ImageOp|string} imgB - Second image.
     * @param {number} x1 - Gradient start X (0–1 relative).
     * @param {number} y1 - Gradient start Y (0–1).
     * @param {number} x2 - Gradient end X (0–1).
     * @param {number} y2 - Gradient end Y (0–1).
     * @returns {ImageOp} A deferred image operation.
     */
    linearBlend(imgA, imgB, x1, y1, x2, y2) {
        return linearBlendOp(imgA, imgB, x1, y1, x2, y2);
    }

    /**
     * Blends two images together using a mask image that controls pixel mixing.
     *
     * @async
     * @param {ImageOp|string} imgToMask - The image whose pixels are blended.
     * @param {ImageOp|string} baseImg - The base/background image.
     * @param {ImageOp|string} mask - The mask image (uses red channel as mask).
     * @returns {ImageOp} A deferred image operation.
     */
    maskedBlend(imgToMask, baseImg, mask) {
        return maskBlendOp(imgToMask, baseImg, mask);
    }

    /**
     * Blends a solid color into an image using a mask, like maskedBlend with
     * the color in place of the base image. The result keeps the image's size
     * and transparency.
     *
     * @param {ImageOp|string} imgToMask - The image whose pixels are blended.
     * @param {ImageOp|string} mask - The mask image (uses red channel as mask).
     * @param {HexColor} color - Hex color string (e.g. "#ff00aa").
     * @returns {ImageOp} A deferred image operation.
     */
    maskedColorBlend(imgToMask, mask, color) {
        return maskBlendColorOp(imgToMask, mask, color);
    }

    /**
     * Sets the alpha value of every pixel in the input image to the specified opacity.
     *
     * @async
     * @param {ImageOp|string} image - The image to make transparent.
     * @param {number} opacityValue - The alpha value to use, in the range 0.0 to 1.0.
     * @returns {ImageOp} A deferred image operation.
     */
    makeTransparent(image, opacityValue) {
        return makeTransparentOp(image, opacityValue);
    }

    /**
     * Loads a font file from this module and registers it in the document
     * via @font-face.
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
     * Sanitizes an input string using DOMPurify.
     *
     * @param {string} str - the string to sanitize
     * @param {object} options - sanitize HTML options
     * @returns {string}
     */
    sanitize(str, options) {
        return DOMPurify.sanitize(str, options);
    }

    /**
     * Escapes HTML markup in a string.
     * @param {string} str
     * @returns {string}
     */
    escapeHTML(str) {
        return escapeHTML(str);
    }

    esc(str) {
        return esc(str);
    }

    getCardClientRect(element) {
        const rect = element.getBoundingClientRect();
        const rootRect = this.card.dom.root.getBoundingClientRect();
        return new DOMRect(
            rect.left - rootRect.left,
            rect.top - rootRect.top,
            rect.width,
            rect.height
        );
    }

    objectToStyle(obj) {
        return Object.entries(obj)
            .map(([key, value]) => `${key.separate('-').toLowerCase()}: ${value}`)
            .join('; ');
    }

    /**
     * Request that this module perform a render update.
     *
     * NOTE:
     *   This function is injected at runtime by `setupRenderPipeline()`.
     *
     * @type {(options?: RequestRenderOptions) => void}
     */
    requestRender;

    /**
     * Called once when the module is initialized.
     * Override to load options, assets, or perform setup.
     *
     * @param {CardFace} card
     * @returns {Promise<void>|void}
     */
    async init(card) {}

    /**
     * Creates card field definitions for this module without requiring an
     * instance or card model.
     *
     * @returns {Array<Field>}
     */
    static createFields() { return []; }

    /**
     * Returns this module instance's card field definitions.
     *
     * @returns {Array<Field>}
     */
    get fields() {
        return this.#fields ??= this.constructor.createFields();
    }

    /**
     * Creates option field definitions for this module without requiring an
     * instance or card model.
     *
     * @returns {Array<Field>}
     */
    static createOptions() { return []; }

    /**
     * Returns this module instance's option field definitions.
     *
     * @returns {Array<Field>}
     */
    get options() {
        return this.#options ??= this.constructor.createOptions();
    }

    /**
     * Stylesheets listed in the module's module.json `stylesheets` array, or
     * its style.css when the array is omitted and the file exists. Assigned
     * when the module is registered for the active game.
     *
     * @type {Array<CSSStyleSheet>}
     */
    static ownStylesheets = [];

    /**
     * The module's folder, assigned when the module is registered for the
     * active game.
     *
     * @type {MountedDirectory}
     */
    static moduleDirectory;

    /**
     * Paths of the files in the module's `assets` folder, relative to that
     * folder. Assigned when the module is registered for the active game.
     *
     * @type {Set<string>}
     */
    static ownAssets = new Set();

    /**
     * Returns the nearest module in this module's extension chain whose
     * `assets` folder includes the asset, starting with this module.
     *
     * @param {string} assetPath - Path relative to a module's `assets` folder.
     * @returns {typeof CardMagicianModule|undefined} - The owning module class,
     * or undefined when no module in the chain includes the asset.
     */
    static assetOwner(assetPath) {
        let Module = this;
        while (Module !== CardMagicianModule) {
            if (Module.ownAssets.has(assetPath)) return Module;
            Module = Object.getPrototypeOf(Module);
        }
    }

    /**
     * Returns the stylesheets applied for this module in cascade order: the
     * stylesheets of the modules it extends, followed by its own. A module
     * whose module.json sets `inheritStylesheets` to false applies only its
     * own stylesheets.
     *
     * @returns {Array<CSSStyleSheet>}
     */
    static get stylesheets() {
        const sheets = [];
        let Module = this;
        while (Module !== CardMagicianModule) {
            sheets.unshift(...Module.ownStylesheets);
            if (Module.moduleMetadata.inheritStylesheets === false) break;
            Module = Object.getPrototypeOf(Module);
        }
        return sheets;
    }

    /**
     * Returns CSS generated at runtime for this module, applied after its
     * stylesheets.
     *
     * @returns {Promise<Array<string>>|Array<string>}
     */
    async styles() { return []; }

    /**
     * Sets up reactive effects connecting card state to module behavior.
     *
     * @param {CardFace} card
     * @param {(deps:()=>any, fn:()=>Promise<void>|void)=>void} watch
     * @returns {void}
     */
    bind(card, watch) {}

    /**
     * Default render function invoked when you requestRender in this function.
     * Output is written into the associated <module-container> specified in the
     * active template.
     *
     * @param {CardFace} card
     * @returns {string|undefined}
     */
    render(card) {}

    /**
     * Additional named render methods may be provided, and invoked from
     * <module-container> elements in templates using the render attribute.
     *
     * This method exists only for documentation and does nothing.
     *
     * @param {CardFace} card
     * @returns {string|undefined}
     */
    renderNamed(card) {}
}

window.CardMagicianModule = CardMagicianModule;

/**
 * A blob URL pointing to an in-memory file, produced by URL.createObjectURL().
 * Example: "blob:http://localhost/abc123"
 * @typedef {string} BlobURL
 */

/**
 * A color expressed as a hex string.
 * Accepts #RGB, #RRGGBB, or #RRGGBBAA formats.
 * @typedef {string} HexColor
 */

/**
 * Blend modes supported by the blending engine.
 *
 * @typedef {(
 *   "multiply" |
 *   "screen" |
 *   "overlay" |
 *   "softLight" |
 *   "hardLight" |
 *   "colorDodge" |
 *   "colorBurn" |
 *   "linearBurn" |
 *   "difference" |
 *   "exclusion" |
 *   "symmetricOverlay"
 * )} BlendMode
 */

/**
 * A single option in a select-type field.
 *
 * @typedef {object} FieldOption
 * @property {string} id              - Option identifier.
 * @property {string} name            - Human-friendly label.
 * @property {BlobURL} [imageUrl]     - Optional icon to render next to the option.
 * @property {Array<FieldOption>} [items]
 *   Nested submenu items (for group selects).
 * @property {boolean} [separator]
 *   If true, renders an <ltc-divider> instead of an option.
 */

/**
 * Value stored in the card model for image-type fields.
 *
 * @typedef {object} ImageFieldValue
 * @property {BlobURL|null} image
 * @property {number} [xOffset]
 * @property {number} [yOffset]
 * @property {number} [width]
 * @property {number} [height]
 */

/**
 * Base properties shared by all field definitions.
 *
 * @typedef {object} BaseField
 * @property {string} id                 - Key under which this field’s value
 *                                         is stored on the card.
 * @property {string} label              - User-facing label.
 * @property {string} [group]            - Optional grouping (creates nested UI groups).
 * @property {string} [default]          - Default value used when card is created.
 */

/**
 * Single-line text input field.
 *
 * @typedef {BaseField & {
 *    type: "input",
 *    inputType?: string
 * }} InputField
 */

/**
 * Multiline text area field.
 *
 * @typedef {BaseField & {
 *    type: "textarea"
 * }} TextareaField
 */

/**
 * Image selection field (with crop parameters, etc.)
 * Set `role` to "art" on the field that holds a card's artwork. Art fields
 * offer the user's art library when choosing an image, and new cards made
 * from library images place the image in the art field.
 *
 * @typedef {Omit<BaseField, "default"> & {
 *    type: "image",
 *    role?: "art",
 *    default?: ImageFieldValue
 * }} ImageField
 */

/**
 * Dropdown select field with nested options.
 *
 * @typedef {BaseField & {
 *    type: "select",
 *    options: Array<FieldOption>,
 *    default: string
 * }} SelectField
 */

/**
 * @typedef {InputField | TextareaField | SelectField | ImageField} Field
 */

/**
 * Reactive card face data model.
 *
 * NOTE:
 *   CardFace is intentionally extensible. Modules may attach arbitrary
 *   additional reactive properties to it, which become visible to other
 *   modules. Only core properties are documented here.
 *
 *
 * @typedef {object} CardFace
 *
 * @property {string} id                             - Face key. e.g. 'front'
 * @property {DOMBuilder} dom
 * @property {DOMBuilder} form
 * @property {Array<Field>} fields
 * @property {Array<CardFace>} subCards              - Nested subcards.
 *
 * @property {function():Promise<object>} save - Saves the face.
 * @property {function(object):Promise<void>} load - Loads face data.
 *
 * @property {function():CardFace|null} parent       - Resolve parent.
 * @property {function():Array<CardMagicianModule>} modules - Active modules.
 */

/**
 * Options passed to requestRender().
 *
 * @typedef {object} RequestRenderOptions
 *
 * @property {string} [render]
 *    Optional name of the specific render method to invoke.
 *    If omitted, the system will update all `<module-container>` instances
 *    associated with this module.
 *
 * @example
 * // Update containers that have a specific render key:
 * this.requestRender({ render: "renderFaceSymbol" });
 *
 * @example
 * // Default: update all containers associated with this module
 * this.requestRender();
 */
