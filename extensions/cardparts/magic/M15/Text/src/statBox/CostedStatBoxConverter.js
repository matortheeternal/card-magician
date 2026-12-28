import StatBoxConverter from './StatBoxConverter.js';

export default class CostedStatBoxConverter extends StatBoxConverter {
    static accepts({ cost }) {
        return Boolean(cost);
    }

    get symbols() {
        const { card } = this.options;
        return card.parseSymbols(this.cost, card.symbolOrder !== 'custom');
    }

    renderCost() {
        const { card, outputSymbols } = this.options;
        const symbols = this.symbols;
        outputSymbols.push(...symbols);
        return (
            `<div class="stat-box-cost">
                <span></span>
                <div class="stat-box-cost-symbols">
                    ${card.symbolsToHTML(symbols, true)}
                </div>
                <span></span>
            </div>`
        );
    }
}
