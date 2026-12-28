import FieldComponent from './FieldComponent.js';
import { esc } from '../../../shared/htmlUtils.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';
import { menuPrefixIcon } from './menuIcons.js';

function displayAttributes(field) {
    if (field.display) return `display="${esc(field.display)}"`;
    return 'tags';
}

export default class MultiselectField extends FieldComponent {
    static tagName = 'cm-multiselect';
    eventKey = 'change';

    static matches(field) {
        return field.type === 'multiselect';
    }

    get select() {
        return this.querySelector('ltc-select');
    }

    render() {
        this.innerHTML = (
            `<ltc-select
              size="small"
              label="${esc(this.field.label)}"
              placeholder="No selection"
              max-options-visible="${this.field.maxOptionsVisible ?? 5}"
              clearable
              multiple
              ${displayAttributes(this.field)}
            >
            ${this.field.options.map(opt => (
                `<ltc-option value="${esc(opt.id)}">`
                + `${menuPrefixIcon(opt, this.model)}${opt.name}</ltc-option>`
            )).join('\n')}
            </ltc-select>`
        );
        this.loadValue();
    }

    loadValue() {
        if (!this.select) return;
        this.select.value = Array.isArray(this.value) ? this.value : [];
    }
}

registerField(MultiselectField);
