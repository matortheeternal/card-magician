import CustomSymbol from './CustomSymbol.js';

const L = localize('custom-mana-symbols');

export default class CustomTypedMana extends CustomSymbol {
    static kind = 'manaType';
    static label = L`Typed mana`;
    static defaultName = L`Type`;
    static editorTag = 'cm-edit-typed-mana-symbol';

    register(registry) {
        registry.addManaType(this.entry);
    }
}
