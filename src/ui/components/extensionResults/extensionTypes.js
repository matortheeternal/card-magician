const L = localize('extensions');

export function extensionTypeLabels() {
    return new Map([
        ['game', L`Games`],
        ['template', L`Templates`],
        ['cardpart', L`Cardparts`],
        ['cardskin', L`Cardskins`],
        ['exporter', L`Exporters`]
    ]);
}
