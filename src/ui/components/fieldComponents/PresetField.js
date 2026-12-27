import FieldComponent from './FieldComponent.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';
import { helpTextSlot } from './helpTextSlot.js';

const L = localize('preset-field');
const CUSTOM = 'custom';

export default class PresetField extends FieldComponent {
    static tagName = 'cm-preset-field';
    #custom = false;

    static matches(field) {
        return field.type === 'preset';
    }

    bind() {
        this.handleEvents('change', { onPresetChange: () => this.onPresetChange() });
        this.handleEvents('input', { onCustomInput: () => this.onCustomInput() });
    }

    get select() {
        return this.querySelector('ltc-select');
    }

    get customInput() {
        return this.querySelector('ltc-input');
    }

    get isPreset() {
        return this.field.options.some(option => option.id === String(this.value));
    }

    renderOptions() {
        return this.field.options.map(option => {
            const id = esc(String(option.id));
            return `<ltc-option value="${id}">${escapeHTML(option.name)}</ltc-option>`;
        }).join('');
    }

    render() {
        this.innerHTML = (
            `<ltc-select
              size="small"
              name="${esc(this.field.id)}"
              label="${esc(this.field.label)}"
              data-change-action="onPresetChange"
            >${helpTextSlot(this.field.hint)}${this.renderOptions()}
                <ltc-option value="${CUSTOM}">${L`Custom`}</ltc-option>
            </ltc-select>
            <ltc-input
              size="small"
              type="number"
              step="any"
              min="${esc(this.field.min ?? '')}"
              label="${esc(this.field.customLabel ?? L`Custom value`)}"
              data-input-action="onCustomInput"
            ></ltc-input>`
        );
        this.#custom = !this.isPreset;
        this.loadValue();
    }

    loadValue() {
        if (!this.select) return;
        this.#custom ||= !this.isPreset;
        this.select.value = this.#custom ? CUSTOM : String(this.value);
        this.customInput.hidden = !this.#custom;
        this.customInput.value = this.value ?? '';
    }

    onPresetChange() {
        this.#custom = this.select.value === CUSTOM;
        this.customInput.hidden = !this.#custom;
        if (this.#custom) return this.customInput.focus();
        this.applyChange(this.select.value);
    }

    onCustomInput() {
        this.applyChange(String(this.customInput.value));
    }
}

registerField(PresetField);
