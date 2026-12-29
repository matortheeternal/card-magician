import CostModule from '../../M15/Cost/main.js';
import { symbolAsset, notchPosition } from './src/futureSymbol.js';

export default class FutureCostModule extends CostModule {
    renderButton({ url, text }, position) {
        if (url) {
            return `<abbr class="future-sym"
                style="${position} background-image: url('${url}')"></abbr>`;
        }
        const kind = isNaN(text) ? 'letter' : 'number';
        return `<abbr class="future-sym generic ${kind}" style="${position}"
            ><span>${this.escapeHTML(text)}</span></abbr>`;
    }

    renderSymbol(card, symbol, { x, y, size }) {
        const position = `left: ${(x - size / 2).toFixed(2)}px;`
            + ` top: ${(y - size / 2).toFixed(2)}px;`
            + ` width: ${size.toFixed(2)}px; height: ${size.toFixed(2)}px;`
            + ` --size: ${size.toFixed(2)}px;`;
        const asset = symbolAsset(symbol.raw);
        if (asset) return this.renderButton(asset, position);
        const fallback = card.symbolsToHTML([symbol], false);
        return `<span class="future-sym-slot" style="${position}">${fallback}</span>`;
    }

    createSymbolsHTML(card, symbols) {
        return symbols.map((symbol, index) =>
            this.renderSymbol(card, symbol, notchPosition(index, symbols.length))
        ).join('');
    }
}
