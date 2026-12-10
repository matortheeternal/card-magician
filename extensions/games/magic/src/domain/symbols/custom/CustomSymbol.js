import { COLORLESS } from '../art/baseSymbolFaces.js';
import { ImageGlyph, LetterGlyph } from '../art/glyphs.js';
import { singleSymbolUrl } from '../art/symbolSvg.js';
import loadDataUrl from '../art/loadDataUrl.js';

const CUSTOM_GLYPH_SCALE = 0.8;

export default class CustomSymbol {
    static kind;
    static label;
    static defaultName;
    static editorTag;
    static defaults = {};

    static async prepare(item) {
        return new this(item, await this.loadGlyph(item));
    }

    static glyphUrl(item) {
        return item.glyph?.imageUrl;
    }

    static async loadGlyph(item) {
        const url = this.glyphUrl(item);
        if (!url) return new LetterGlyph(item.symbol.toUpperCase());
        return new ImageGlyph(await loadDataUrl(url), CUSTOM_GLYPH_SCALE);
    }

    static previewText(id) {
        return `{${id}}`;
    }

    static initialize(item) {
        Object.assign(item, { kind: this.kind, symbol: '' }, this.defaults);
    }

    constructor(item, glyph) {
        this.item = item;
        this.glyph = glyph;
    }

    get id() {
        return this.item.symbol.toUpperCase();
    }

    get name() {
        return this.item.name || this.id;
    }

    get entry() {
        return { id: this.id, name: this.name };
    }

    get isColor() {
        return false;
    }

    get face() {
        return { color: COLORLESS, glyph: this.glyph };
    }

    artwork(size) {
        return { url: singleSymbolUrl(this.face, size), oversized: false };
    }

    register() {
        throw new Error(`${this.constructor.name} must implement register()`);
    }
}
