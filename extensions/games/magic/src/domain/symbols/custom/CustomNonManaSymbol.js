import CustomSymbol from './CustomSymbol.js';

const L = localize('custom-mana-symbols');

export default class CustomNonManaSymbol extends CustomSymbol {
    static kind = 'nonMana';
    static label = L`Non-mana symbol`;
    static defaultName = L`Symbol`;
    static editorTag = 'cm-edit-non-mana-symbol';

    artwork(size) {
        const url = this.item.image?.imageUrl;
        if (!url) return super.artwork(size);
        return { url, oversized: false };
    }

    register(registry) {
        registry.addNonManaSymbol(this.entry);
    }
}
