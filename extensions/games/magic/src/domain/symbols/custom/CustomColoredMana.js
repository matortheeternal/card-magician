import CustomSymbol from './CustomSymbol.js';
import { COLORLESS } from '../art/baseSymbolFaces.js';
import cardskinGlyphUrl from './cardskinGlyphUrl.js';
import cardskinColorDefinition from './cardskinColorDefinition.js';
import ReservedSymbolError from './ReservedSymbolError.js';

const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const RECOLOR_BASES = new Set(['w', 'u', 'b', 'r', 'g', 'c', 'a', 'm']);
const DEFAULT_RECOLOR_BASE = 'w';
const MULTICOLOR_SYMBOL = 'M';

export default class CustomColoredMana extends CustomSymbol {
    static glyphUrl(item) {
        return super.glyphUrl(item) ?? cardskinGlyphUrl(item.cardskin);
    }

    static previewText(id) {
        return `{${id}}{W/${id}}{${id}/H}`;
    }

    get isColor() {
        return true;
    }

    get definition() {
        return cardskinColorDefinition(this.cardskin) ?? {};
    }

    get color() {
        const color = this.item.color ?? this.definition.color;
        return HEX_COLOR.test(color) ? color : COLORLESS;
    }

    get recolorBase() {
        const recolorBase = this.item.recolorBase ?? this.definition.recolorBase;
        return RECOLOR_BASES.has(recolorBase) ? recolorBase : DEFAULT_RECOLOR_BASE;
    }

    get cardskin() {
        return this.item.cardskin ?? null;
    }

    get pie() {
        if (!this.cardskin) return null;
        return activeGame.getCardskin(this.cardskin.id)?.pie(this.cardskin.color) ?? null;
    }

    get checksColorPie() {
        return this.item.checkColorPie ?? Boolean(this.pie);
    }

    get face() {
        return { color: this.color, glyph: this.glyph };
    }

    register(registry) {
        if (this.id === MULTICOLOR_SYMBOL) throw new ReservedSymbolError();
        registry.addColor(this.entry);
    }
}
