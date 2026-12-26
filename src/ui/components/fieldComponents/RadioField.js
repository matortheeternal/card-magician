import FieldComponent from './FieldComponent.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';

export default class RadioField extends FieldComponent {
    static tagName = 'cm-radio-field';
    eventKey = 'change';

    static matches(field) {
        return field.type === 'radio';
    }

    get group() {
        return this.querySelector('ltc-radio-group');
    }

    renderOption(option) {
        const content = this.field.renderOption?.(option) ?? escapeHTML(option.name);
        return `<ltc-radio variant="button" value="${esc(option.id)}">
            ${content}
        </ltc-radio>`;
    }

    render() {
        const helpText = this.field.description
            ? `<span data-slot="help-text">${escapeHTML(this.field.description)}</span>`
            : '';
        this.innerHTML = `
            <ltc-radio-group size="small" name="${esc(this.field.id)}"
                label="${esc(this.field.label)}">
                ${helpText}
                ${this.field.options.map(option => this.renderOption(option)).join('')}
            </ltc-radio-group>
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
