import FieldComponent from './FieldComponent.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';
import { esc } from '../../../shared/htmlUtils.js';

export default class ColorField extends FieldComponent {
    static tagName = 'cm-color';

    static matches(field) {
        return field.type === 'color';
    }

    get input() {
        return this.querySelector('input[type="color"]');
    }

    render() {
        const id = `color-${esc(this.field.id)}`;
        this.innerHTML = (
            `<label class="field-label" for="${id}">${esc(this.field.label)}</label>
            <input
              id="${id}"
              type="color"
              name="${esc(this.field.id)}"
              aria-label="${esc(this.field.label)}"
            />`
        );
        this.loadValue();
    }

    inputValue(value) {
        this.input.value = value;
        this.input.dispatchEvent(new Event(this.eventKey, { bubbles: true }));
    }

    loadValue() {
        if (!this.input) return;
        this.input.value = this.value;
    }
}

registerField(ColorField);
