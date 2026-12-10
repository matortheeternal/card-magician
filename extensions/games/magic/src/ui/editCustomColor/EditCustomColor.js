import EditCustomManaSymbol from '../editCustomManaSymbol/EditCustomManaSymbol.js';
import CustomColoredMana from '../../domain/symbols/custom/CustomColoredMana.js';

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

export default class EditCustomColor extends EditCustomManaSymbol {
    static kind = CustomColoredMana;
    #entry = null;

    set entry(value) {
        this.#entry = value;
        this.symbol = value.item;
    }

    get entry() {
        return this.#entry;
    }

    bind() {
        super.bind();
        this.enabledSwitch.addEventListener('sl-change', () => this.emit('toggle-color', {
            entry: this.entry,
            enabled: this.enabledSwitch.checked
        }));
        this.on('cm-field-changed', () => this.renderName());
    }

    get enabledSwitch() {
        return this.querySelector('header sl-switch');
    }

    get nameText() {
        return this.querySelector('header strong');
    }

    get identityFields() {
        return [...super.identityFields, { id: 'color', type: 'color', label: L`Color` }];
    }

    get kindFields() {
        return [
            {
                id: 'recolorBase', type: 'select', label: L`Recolor from`,
                options: recolorBaseOptions()
            },
            { id: 'glyph', type: 'image', label: L`Glyph`, disableCrop: true },
            { id: 'checkColorPie', type: 'checkbox', label: L`Check color pie` }
        ];
    }

    renderSource() {
        if (!this.entry.isFromCardskin) return '';
        const { sourceName } = this.entry.cardskinColor;
        return `<small class="text-muted">${L`From ${sourceName}`}</small>`;
    }

    renderDeleteButton() {
        if (this.entry.isFromCardskin) return '';
        return `<sl-icon-button name="x-lg" label="${L`Delete color`}"
            data-click-action="deleteSymbol"></sl-icon-button>`;
    }

    renderSettings() {
        if (!this.entry.isEnabled) return '';
        return (
            `<section>
                <div class="identity-fields">
                    ${this.renderFields(this.identityFields)}
                </div>
                <small class="registration-error" role="alert" hidden></small>
                <div class="kind-fields">${this.renderFields(this.kindFields)}</div>
                <section class="symbol-preview" hidden>
                    <small>${L`Symbol Preview`}</small>
                    <div class="preview-symbols"></div>
                </section>
            </section>`
        );
    }

    renderName() {
        this.nameText.textContent = this.entry.name;
    }

    render() {
        const checked = this.entry.isEnabled ? 'checked' : '';
        this.innerHTML = (
            `<header>
                <sl-switch ${checked}><strong></strong></sl-switch>
                ${this.renderSource()}
                ${this.renderDeleteButton()}
            </header>
            ${this.renderSettings()}`
        );
        this.renderName();
    }
}

customElements.define('cm-edit-custom-color', EditCustomColor);
