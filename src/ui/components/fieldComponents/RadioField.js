import FieldComponent from './FieldComponent.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';

export default class RadioField extends FieldComponent {
    static tagName = 'cm-radio-field';
    eventKey = 'sl-change';

    static matches(field) {
        return field.type === 'radio';
    }

    get group() {
        return this.querySelector('sl-radio-group');
    }

    renderOption(option) {
        const content = this.field.renderOption?.(option) ?? escapeHTML(option.name);
        return `<sl-radio-button value="${esc(option.id)}">${content}</sl-radio-button>`;
    }

    render() {
        this.innerHTML = `
            <sl-radio-group size="small" name="${esc(this.field.id)}"
                label="${esc(this.field.label)}"
                help-text="${esc(this.field.description)}">
                ${this.field.options.map(option => this.renderOption(option)).join('')}
            </sl-radio-group>
        `;
        this.loadValue();
    }

    inputValue(value) {
        this.applyChange(value);
    }

    loadValue() {
        this.group.value = this.value;
    }
}

registerField(RadioField);
