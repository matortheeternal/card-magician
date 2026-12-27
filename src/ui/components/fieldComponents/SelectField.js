import FieldComponent from './FieldComponent.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';
import { helpTextSlot } from './helpTextSlot.js';

export default class SelectField extends FieldComponent {
    static tagName = 'cm-select';
    eventKey = 'change';

    static matches(field) {
        return field.type === 'select';
    }

    get select() {
        return this.querySelector('ltc-select');
    }

    renderOptions() {
        return this.field.options.map(opt => {
            const id = esc(escapeHTML(String(opt.id)));
            const disabled = opt.disabled ? 'disabled' : '';
            return `<ltc-option value="${id}" ${disabled}>${opt.name ?? opt.label}
                    </ltc-option>`;
        }).join('\n');
    }

    renderSizer() {
        if (!this.field.compact) return '';
        const labels = this.field.options.map(({ name, label }) =>
            `<span>${name ?? label}</span>`).join('');
        return `<span class="select-sizer" aria-hidden="true">${labels}</span>`;
    }

    render() {
        this.innerHTML = (
            `<ltc-select
              size="small"
              name="${esc(this.field.id)}"
              label="${esc(this.field.label)}"
            >${helpTextSlot(this.field.hint)}${this.renderOptions()}</ltc-select>`
            + this.renderSizer()
        );
        this.loadValue();
    }

    loadValue() {
        this.select.value = this.value;
    }

    inputValue(value) {
        this.select.value = value;
        this.select.dispatchEvent(new Event(this.eventKey, { bubbles: true }));
    }

    async getChangedValue(event) {
        return event.target.value;
    }
}

registerField(SelectField);
