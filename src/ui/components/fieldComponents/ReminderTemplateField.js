import FieldComponent from './FieldComponent.js';
import { esc } from '../../../shared/htmlUtils.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';

const L = localize('reminder-template-field');

const MARKER_COMMANDS = [
    {
        token: '{number}',
        label: () => L`Number`,
        description: () => L`Numeric parameter: renders as a word, digits,`
            + ` multiplier, or repeated mana symbols depending on context.`
    },
    {
        token: '{cost}',
        label: () => L`Cost`,
        description: () => L`Cost parameter: adapts mana and action costs`
            + ` (e.g. pay {2}, pays {2}, sacrifices a creature).`
    },
    {
        token: '{type}',
        label: () => L`Type`,
        description: () => L`Type parameter: matches singular or plural form`
            + ` and adjusts a/an (e.g. an Elf, artifacts).`
    },
    {
        token: '{quality}',
        label: () => L`Quality`,
        description: () => L`Quality list parameter: joins colors or qualities`
            + ` with "or" (e.g. white, blue, or black).`
    },
    {
        token: '{name}',
        label: () => L`Name`,
        description: () => L`Card name parameter: uses the short name for`
            + ` legendary cards.`
    },
    {
        token: '{pt}',
        label: () => L`P/T`,
        description: () => L`Power and toughness parameter (e.g. 2/2).`
    },
    {
        token: '{self}',
        label: () => L`Self`,
        description: () => L`Card type from the type line (e.g. creature,`
            + ` artifact, enchantment).`
    },
    {
        token: '{keyword}',
        label: () => L`Keyword`,
        description: () => L`Printed keyword and parameter (e.g. "amass Orcs 3"`
            + ` in "To {keyword}, ...").`
    }
];

export default class ReminderTemplateField extends FieldComponent {
    static tagName = 'cm-reminder-template';
    eventKey = 'sl-input';

    static matches(field) {
        return field.type === 'reminder-template';
    }

    get textarea() {
        return this.querySelector('sl-textarea');
    }

    get toolbar() {
        return this.querySelector('.marker-toolbar');
    }

    bind() {
        super.bind();
        this.toolbar.addEventListener('pointerdown', event => {
            if (event.target.closest('button')) event.preventDefault();
        });
        this.toolbar.addEventListener('click', event => {
            const button = event.target.closest('button[data-token]');
            if (button) this.insertToken(button.dataset.token);
        });
    }

    insertToken(token) {
        const area = this.textarea;
        const native = area.input;
        const value = area.value ?? '';
        const start = native?.selectionStart ?? value.length;
        const end = native?.selectionEnd ?? value.length;
        const next = value.slice(0, start) + token + value.slice(end);
        const caret = start + token.length;
        area.value = next;
        area.dispatchEvent(new Event(this.eventKey, { bubbles: true }));
        area.focus();
        native?.setSelectionRange(caret, caret);
    }

    renderToolbarButton(command) {
        const label = command.label();
        const tooltip = document.createElement('sl-tooltip');
        tooltip.content = command.description();
        tooltip.hoist = true;
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.token = command.token;
        button.textContent = command.token;
        button.setAttribute('aria-label', L`Insert ${label} (${command.token})`);
        tooltip.append(button);
        return tooltip;
    }

    render() {
        this.innerHTML = `
            <div class="marker-toolbar" role="group"
                 aria-label="${esc(L`Insert template markers`)}"></div>
            <sl-textarea
                size="small"
                resize="auto"
                rows="4"
                autocomplete="off"
                name="${esc(this.field.id)}"
                label="${esc(this.field.label)}"
            ></sl-textarea>`;
        this.toolbar.append(...MARKER_COMMANDS.map(cmd => this.renderToolbarButton(cmd)));
        this.loadValue();
    }

    loadValue() {
        if (!this.textarea) return;
        this.textarea.value = this.value ?? '';
    }
}

registerField(ReminderTemplateField);
