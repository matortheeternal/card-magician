import EditCustomManaSymbol from '../editCustomManaSymbol/EditCustomManaSymbol.js';
import CustomColoredMana from '../../domain/symbols/custom/CustomColoredMana.js';

const L = localize('edit-custom-color');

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
        this.enabledSwitch.addEventListener('change', () => this.emit('toggle-color', {
            entry: this.entry,
            enabled: this.enabledSwitch.checked
        }));
        this.on('cm-field-changed', () => this.renderName());
    }

    get colorPieField() {
        return {
            id: 'checkColorPie', type: 'switch', size: 'small',
            label: L`Include in color pie inspections`
        };
    }

    get enabledSwitch() {
        return this.querySelector('header ltc-checkbox');
    }

    get nameText() {
        return this.querySelector('header strong');
    }

    renderSource() {
        return '';
    }

    renderDeleteButton() {
        return '';
    }

    renderSettings() {
        if (!this.entry.isEnabled) return '';
        return (
            `<section>
                <div class="identity-fields">
                    ${this.renderFields(this.identityFields)}
                </div>
                <small class="registration-error" role="alert" hidden></small>
                ${this.renderKindFields()}
            </section>`
        );
    }

    renderKindFields() {
        if (!this.kindFields.length) return '';
        return `<div class="kind-fields">${this.renderFields(this.kindFields)}</div>`;
    }

    renderName() {
        this.nameText.textContent = this.entry.name;
    }

    render() {
        const checked = this.entry.isEnabled ? 'checked' : '';
        this.innerHTML = (
            `<header>
                <ltc-checkbox variant="switch" ${checked}><strong></strong></ltc-checkbox>
                ${this.renderSource()}
                <div class="symbol-preview" hidden>
                    <div class="preview-symbols"></div>
                </div>
                ${this.renderDeleteButton()}
            </header>
            ${this.renderSettings()}`
        );
        this.renderName();
    }
}
