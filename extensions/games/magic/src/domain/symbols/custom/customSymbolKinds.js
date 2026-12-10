import CustomTypedMana from './CustomTypedMana.js';
import CustomNonManaSymbol from './CustomNonManaSymbol.js';

export const customSymbolKinds = [CustomTypedMana, CustomNonManaSymbol];

export function kindOf(item) {
    return customSymbolKinds.find(kind => kind.kind === item.kind);
}
