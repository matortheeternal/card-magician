import CustomColoredMana from './CustomColoredMana.js';
import CustomTypedMana from './CustomTypedMana.js';
import CustomNonManaSymbol from './CustomNonManaSymbol.js';

export const customSymbolKinds = [
    CustomColoredMana, CustomTypedMana, CustomNonManaSymbol
];

export function kindOf(item) {
    return customSymbolKinds.find(kind => kind.kind === item.kind);
}
