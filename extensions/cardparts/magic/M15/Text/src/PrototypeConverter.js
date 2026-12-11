export const PrototypeConverter = {
    match(str) {
        return activeGame.textStructures.matchPrototype(str);
    },
    convert(match, { convertParagraphs, card, outputSymbols }) {
        const { cost, pt, reminder, rules } = match.groups;
        const symbols = card.parseSymbols(cost, card.symbolOrder !== 'custom');
        outputSymbols.push(...symbols);
        return (
            `<div class="prototype">
                <auto-fit-text class="prototype-text" max="16">
                    ${convertParagraphs(`Prototype${reminder}`)}
                </auto-fit-text>
                <div class="prototype-cost">${card.symbolsToHTML(symbols, true)}</div>
                <div class="prototype-pt">${pt}</div>
            </div>
            ${convertParagraphs(rules)}`
        );
    }
};
