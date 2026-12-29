const L = localize('module-M15-scheme-frame');

export default () => [{
    id: 'frame',
    type: 'select',
    label: L`Frame`,
    options: [
        { id: 'duskmourn', name: L`Duskmourn` },
        { id: 'archenemy', name: L`Archenemy` },
        { id: 'bolas', name: L`Nicol Bolas` },
    ],
    default: 'duskmourn'
}];
