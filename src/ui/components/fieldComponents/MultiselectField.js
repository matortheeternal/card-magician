import FieldComponent from './FieldComponent.js';
import { esc } from '../../../shared/htmlUtils.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';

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
              max-options-visible="5"
              clearable
              multiple
              tags
            >
            ${this.field.options.map(opt => (
                `<ltc-option value="${esc(opt.id)}">${opt.name}</ltc-option>`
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
