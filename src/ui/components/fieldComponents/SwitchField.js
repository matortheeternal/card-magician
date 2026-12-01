import FieldComponent from './FieldComponent.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';

export default class SwitchField extends FieldComponent {
    static tagName = 'cm-switch-field';
    eventKey = 'sl-change';

    static matches(field) {
        return field.type === 'switch';
    }

    get switch() {
        return this.querySelector('sl-switch');
    }

    get size() {
        return this.field.size ?? 'medium';
    }

    render() {
        const label = escapeHTML(this.field.label || '');
        this.innerHTML = `<sl-switch size="${esc(this.size)}">${label}</sl-switch>`;
        this.loadValue();
    }

    loadValue() {
        if (!this.switch) return;
        this.switch.checked = Boolean(this.value);
    }

    async getChangedValue(event) {
        return event.target.checked;
    }
}

registerField(SwitchField);
