const L = localize('module-future-frame');

export default () => [{
    id: 'frame',
    type: 'select',
    label: L`Frame`,
    options: [
        { id: 'mystery', name: L`Mystery Booster` },
        { id: 'future',  name: L`Future Sight` },
    ]
}, {
    id: 'multicolorGradient',
    type: 'select',
    label: L`Multicolor Gradient`,
    options: [
        { id: 'trim', name: L`Trim Only` },
        { id: 'none', name: L`None` },
        { id: 'full', name: L`Full Card` },
    ]
}, {
    id: 'artifactGradient',
    type: 'select',
    label: L`Artifact Gradient`,
    options: [
        { id: 'trim', name: L`Trim Only` },
        { id: 'full', name: L`Full Card` },
    ]
}];
