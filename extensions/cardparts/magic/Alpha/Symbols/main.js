import autoOption from '../../M15/Frame/src/autoOption.js';
import oldSymbolUrl from './src/oldSymbolUrl.js';

const L = localize('module-alpha-symbols');

function computeSymbolStyle(card) {
    return card.frame === 'fourthEdition' ? 'fourthEdition' : 'original';
}

export default class AlphaSymbolsModule extends CardMagicianModule {
    static createOptions() {
        return [{
            id: 'symbolStyle',
            type: 'select',
            label: L`Mana Symbols`,
            options: [
                autoOption(computeSymbolStyle),
                { id: 'original',       name: L`Original` },
                { id: 'fourthEdition',  name: L`Fourth Edition` },
                { id: 'modern',         name: L`Modern` },
            ]
        }];
    }

    async init(card) {
        const modernSymbolsToHTML = card.symbolsToHTML.bind(card);
        Object.defineProperty(card, 'symbolsToHTML', {
            value: (symbols, useTall = false) => {
                const style = card.resolved.symbolStyle;
                if (style === 'modern') return modernSymbolsToHTML(symbols, useTall);
                return this.oldSymbolsToHTML(symbols, style, modernSymbolsToHTML);
            },
            writable: true,
            configurable: true
        });
    }

    oldSymbolsToHTML(symbols, style, modernSymbolsToHTML) {
        return symbols.map(symbol => {
            const url = oldSymbolUrl(symbol, style);
            return url
                ? `<abbr class="sym" style="background-image: url('${url}')"></abbr>`
                : modernSymbolsToHTML([symbol], false);
        }).join('');
    }

    redrawSymbols(card) {
        const { symbolStyle } = card.resolved;
        if (symbolStyle === this.drawnStyle) return;
        this.drawnStyle = symbolStyle;
        changed(card, 'symbolOrder');
    }

    bind(card, watch) {
        watch(card, ['symbolStyle', 'frame'], () => this.redrawSymbols(card));
    }
}
