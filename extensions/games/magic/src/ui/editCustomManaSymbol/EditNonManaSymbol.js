import EditCustomManaSymbol from './EditCustomManaSymbol.js';
import CustomNonManaSymbol from '../../domain/symbols/custom/CustomNonManaSymbol.js';

const L = localize('edit-custom-mana-symbol');

export default class EditNonManaSymbol extends EditCustomManaSymbol {
    static kind = CustomNonManaSymbol;

    get kindFields() {
        return [
            { id: 'image', type: 'image', label: L`Image`, disableCrop: true }
        ];
    }
}

customElements.define(CustomNonManaSymbol.editorTag, EditNonManaSymbol);
