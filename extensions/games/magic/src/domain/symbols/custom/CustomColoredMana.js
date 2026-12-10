import CustomSymbol from './CustomSymbol.js';
import { COLORLESS } from '../art/baseSymbolFaces.js';
import cardskinGlyphUrl from './cardskinGlyphUrl.js';
import ReservedSymbolError from './ReservedSymbolError.js';

const L = localize('custom-mana-symbols');
const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const RECOLOR_BASES = new Set(['w', 'u', 'b', 'r', 'g', 'c', 'a', 'm']);
const DEFAULT_RECOLOR_BASE = 'w';
const MULTICOLOR_SYMBOL = 'M';

export default class CustomColoredMana extends CustomSymbol {
    static kind = 'color';
    static label = L`Colored mana`;
    static defaultName = L`Color`;
    static editorTag = 'cm-edit-colored-mana-symbol';
    static defaults = { color: '#e07b39' };

    static glyphUrl(item) {
        return super.glyphUrl(item) ?? cardskinGlyphUrl(item.cardskin);
    }

    static previewText(id) {
        return `{${id}}{W/${id}}{${id}/H}`;
    }

    get isColor() {
        return true;
    }

    get color() {
        const { color } = this.item;
        return HEX_COLOR.test(color) ? color : COLORLESS;
    }

    get recolorBase() {
        const { recolorBase } = this.item;
        return RECOLOR_BASES.has(recolorBase) ? recolorBase : DEFAULT_RECOLOR_BASE;
    }

    get cardskin() {
        return this.item.cardskin ?? null;
    }

    get face() {
        return { color: this.color, glyph: this.glyph };
    }

    register(registry) {
        if (this.id === MULTICOLOR_SYMBOL) throw new ReservedSymbolError();
        registry.addColor(this.entry);
    }
}
