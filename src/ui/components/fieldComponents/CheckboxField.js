import FieldComponent from './FieldComponent.js';
import { escapeHTML } from '../../../shared/htmlUtils.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';

export default class CheckboxField extends FieldComponent {
    static tagName = 'cm-checkbox-field';
    eventKey = 'sl-change';

    static matches(field) {
        return field.type === 'checkbox';
    }

    get checkbox() {
        return this.querySelector('sl-checkbox');
    }

    render() {
        const label = escapeHTML(this.field.label || '');
        this.innerHTML = `<sl-checkbox size="small">${label}</sl-checkbox>`;
        this.loadValue();
    }

    loadValue() {
        if (!this.checkbox) return;
        this.checkbox.checked = Boolean(this.value);
    }

    async getChangedValue(event) {
        return event.target.checked;
    }
}

registerField(CheckboxField);
