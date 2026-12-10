import CustomSymbol from './CustomSymbol.js';
import { COLORLESS } from '../art/baseSymbolFaces.js';

const L = localize('custom-mana-symbols');
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

export default class CustomColoredMana extends CustomSymbol {
    static kind = 'color';
    static label = L`Colored mana`;
    static defaultName = L`Color`;
    static editorTag = 'cm-edit-colored-mana-symbol';
    static defaults = { color: '#e07b39' };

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

    get cardskin() {
        return this.item.cardskin ?? null;
    }

    get face() {
        return { color: this.color, glyph: this.glyph };
    }

    register(registry) {
        registry.addColor(this.entry);
    }
}
