const L = localize('extensions');

export function extensionTypeLabels() {
    return new Map([
        ['game', L`Games`],
        ['template', L`Templates`],
        ['cardpart', L`Cardparts`],
        ['exporter', L`Exporters`]
    ]);
}
