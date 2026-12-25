const L = localize('module-alpha-frame');

export default () => [{
    id: 'frame',
    type: 'select',
    label: L`Frame`,
    options: [
        { id: 'alpha',          name: L`Alpha` },
        { id: 'fourthEdition',  name: L`Fourth Edition` },
    ]
}, {
    id: 'landColoring',
    type: 'select',
    label: L`Land Coloring`,
    options: [
        { id: 'mana',           name: L`Mana Colors` },
        { id: 'arabianNights',  name: L`Arabian Nights` },
        { id: 'antiquities',    name: L`Antiquities` },
        { id: 'legends',        name: L`Legends` },
        { id: 'theDark',        name: L`The Dark` },
        { id: 'fallenEmpires',  name: L`Fallen Empires` },
        { id: 'iceAge',         name: L`Ice Age` },
        { id: 'homelands',      name: L`Homelands` },
        { id: 'alliances',      name: L`Alliances` },
    ]
}, {
    id: 'dualLandBlend',
    type: 'select',
    label: L`Dual Land Blend`,
    options: [
        { id: 'alpha',      name: L`Nested` },
        { id: 'gradient',   name: L`Gradient` },
    ]
}, {
    id: 'multicolorGradient',
    type: 'select',
    label: L`Multicolor Gradient`,
    options: [
        { id: 'none',       name: L`None` },
        { id: 'full',       name: L`Full Card` },
        { id: 'trim',       name: L`Trim Only` },
    ]
}, {
    id: 'artifactGradient',
    type: 'select',
    label: L`Artifact Gradient`,
    options: [
        { id: 'trim',       name: L`Trim Only` },
        { id: 'full',       name: L`Full Card` },
    ]
}];
