import { markInspectionTarget } from './inspectionTargets.js';
import FieldComponent from './FieldComponent.js';
import { esc } from '../../../shared/htmlUtils.js';
import { helpTextSlot } from './helpTextSlot.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';

const L = localize('card-form');

function maxLengthAttribute(field) {
    if (!field.maxLength) return '';
    return `maxlength="${field.maxLength}"`;
}

export default class InputField extends FieldComponent {
    static tagName = 'cm-input';
    #inspectionFindings = [];

    static matches(field) {
        return field.type === 'input' || !field.type;
    }

    setModelAndField(model, field) {
        this.eventKey = field.eventKey ?? 'input';
        super.setModelAndField(model, field);
    }

    get input() {
        return this.querySelector('ltc-input');
    }

    get inspectionButton() {
        return this.input.querySelector('ltc-button[data-slot="suffix"]');
    }

    setInspectionFindings(findings) {
        this.#inspectionFindings = findings;
        this.renderInspectionWarning();
    }

    createInspectionButton() {
        const button = document.createElement('ltc-button');
        button.variant = 'icon';
        button.dataset.slot = 'suffix';
        button.setAttribute('aria-label', L`Inspection warning`);
        button.setAttribute('aria-haspopup', 'dialog');
        const icon = document.createElement('ltc-icon');
        icon.name = 'exclamation-triangle';
        button.append(icon);
        const container = this.input.querySelector(':scope > .ltc-input-box')
            ?? this.input;
        container.append(button);
        return button;
    }

    renderInspectionWarning() {
        const findings = this.#inspectionFindings;
        this.input.classList.toggle('inspection-warning', findings.length > 0);
        if (!findings.length) {
            this.inspectionButton?.remove();
            return;
        }
        const button = this.inspectionButton ?? this.createInspectionButton();
        markInspectionTarget(button, findings);
    }

    render() {
        this.innerHTML = (
            `<ltc-input
              size="small"
              name="${esc(this.field.id)}"
              label="${esc(this.field.label)}"
              placeholder="${esc(this.field.placeholder || '')}"
              autocomplete="off"
              type="${this.field.inputType || 'text'}"
              ${maxLengthAttribute(this.field)}
            >${helpTextSlot(this.field.hint)}</ltc-input>`
        );
        this.loadValue();
        this.renderInspectionWarning();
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

registerField(InputField);
