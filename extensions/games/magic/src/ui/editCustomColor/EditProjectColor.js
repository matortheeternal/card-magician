import EditCustomColor from './EditCustomColor.js';

const L = localize('edit-custom-color');

function recolorBaseOptions() {
    return [
        { id: 'w', name: L`White` },
        { id: 'u', name: L`Blue` },
        { id: 'b', name: L`Black` },
        { id: 'r', name: L`Red` },
        { id: 'g', name: L`Green` },
        { id: 'c', name: L`Colorless` },
        { id: 'a', name: L`Artifact` },
        { id: 'm', name: L`Multicolor` }
    ];
}

export default class EditProjectColor extends EditCustomColor {
    get identityFields() {
        return [...super.identityFields, { id: 'color', type: 'color', label: L`Color` }];
    }

    get kindFields() {
        return [
            {
                id: 'recolorBase', type: 'select', label: L`Recolor from`,
                options: recolorBaseOptions()
            },
            { id: 'glyph', type: 'compactImage', label: L`Glyph` },
            {
                id: 'checkColorPie', type: 'switch', size: 'small',
                label: L`Include in color pie inspections`
            }
        ];
    }

    renderDeleteButton() {
        return `<sl-icon-button name="x-lg" label="${L`Delete color`}"
            data-click-action="deleteSymbol"></sl-icon-button>`;
    }
}

customElements.define('cm-edit-project-color', EditProjectColor);
