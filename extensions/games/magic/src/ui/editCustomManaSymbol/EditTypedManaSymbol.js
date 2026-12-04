import EditCustomManaSymbol from './EditCustomManaSymbol.js';
import CustomTypedMana from '../../domain/symbols/custom/CustomTypedMana.js';

const L = localize('edit-custom-mana-symbol');

export default class EditTypedManaSymbol extends EditCustomManaSymbol {
    static kind = CustomTypedMana;

    get kindFields() {
        return [
            { id: 'glyph', type: 'image', label: L`Glyph`, disableCrop: true }
        ];
    }
}

customElements.define(CustomTypedMana.editorTag, EditTypedManaSymbol);
