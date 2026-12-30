const L = localize('module-M15-token-frame');

export default () => [{
    id: 'frame',
    type: 'select',
    label: L`Frame`,
    options: [
        { id: 'standard', name: L`Standard` },
        { id: 'clear', name: L`Clear` },
    ],
    default: 'standard'
}, {
    id: 'nyxStyle',
    type: 'select',
    label: L`Nyx`,
    options: [
        { id: 'disabled', name: L`Disabled` },
        { id: 'standard', name: L`Standard` },
    ],
    default: 'disabled'
}];
