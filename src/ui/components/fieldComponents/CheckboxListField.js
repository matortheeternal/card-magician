import FieldComponent from './FieldComponent.js';
import { emit, esc } from '../../../shared/htmlUtils.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';

export default class CheckboxListField extends FieldComponent {
    static tagName = 'cm-checkbox-list';

    static matches(field) {
        return field.type === 'checkboxlist';
    }

    get checkboxes() {
        return this.querySelectorAll('ltc-checkbox');
    }

    render() {
        this.innerHTML = (
            `<div class="label">${this.field.label}</div>
            <div class="checkbox-list">
                ${this.field.options.map(opt => `
                    <ltc-checkbox
                        data-id="${esc(opt.id)}"
                        size="small"
                        ${opt.disabled ? 'disabled' : ''}>
                        ${opt.label ?? opt.name}
                    </ltc-checkbox>
                `).join('')}
            </div>`
        );
        this.loadValue();
    }

    loadValue() {
        if (!this.checkboxes.length || !this.value) return;
        this.checkboxes.forEach(checkbox => {
            const optionId = checkbox.dataset.id;
            checkbox.checked = Boolean(this.value[optionId]);
        });
    }

    async onChange(e) {
        const checkbox = e.target.closest('ltc-checkbox');
        const optionId = checkbox?.dataset?.id;
        if (!optionId) return;
        const oldValue = this.value;
        const newValue = { ...oldValue, [optionId]: e.target.checked };
        this.value = newValue;
        emit(this, 'cm-field-changed', { fieldId: this.field.id, oldValue, newValue });
    }
}

registerField(CheckboxListField);
