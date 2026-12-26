const L = localize('module-eighth-land-frame');

export default () => [{
    id: 'frame',
    type: 'select',
    label: L`Frame`,
    options: [
        { id: 'zendikar', name: L`Zendikar` },
        { id: 'unhinged', name: L`Unhinged` },
    ],
}];
