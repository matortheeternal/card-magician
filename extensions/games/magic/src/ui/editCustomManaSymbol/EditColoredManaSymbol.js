import EditCustomManaSymbol from './EditCustomManaSymbol.js';
import CustomColoredMana from '../../domain/symbols/custom/CustomColoredMana.js';

const L = localize('edit-custom-mana-symbol');

export default class EditColoredManaSymbol extends EditCustomManaSymbol {
    static kind = CustomColoredMana;

    get identityFields() {
        return [...super.identityFields, { id: 'color', type: 'color', label: L`Color` }];
    }

    get kindFields() {
        return [
            { id: 'glyph', type: 'image', label: L`Glyph`, disableCrop: true }
        ];
    }
}

customElements.define(CustomColoredMana.editorTag, EditColoredManaSymbol);
