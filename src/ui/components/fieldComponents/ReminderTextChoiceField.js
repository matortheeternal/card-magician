import FieldComponent from './FieldComponent.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';

const L = localize('reminder-text-dialog');
const modalL = localize('reminder-text-modal');
const custom = 'custom';
const none = 'none';
const typeLabels = {
    static: () => L`Static`,
    granted: () => L`Granted`,
    anthem: () => L`Anthem`,
    standalone: () => L`Standalone`,
    inline: () => L`Inline`,
    other: () => L`Other`
};

export default class ReminderTextChoiceField extends FieldComponent {
    static tagName = 'cm-reminder-text-choice';

    static matches(field) { return field.type === 'reminder-text-choice'; }

    get dropdown() { return this.querySelector('sl-dropdown'); }
    get trigger() { return this.querySelector('sl-button'); }
    get customText() { return this.querySelector('sl-textarea'); }
    get items() { return this.querySelectorAll('sl-menu-item'); }
    get labelElement() { return this.querySelector('.sl-field__label'); }
    get helpText() { return this.querySelector('small'); }
    get menu() { return this.querySelector('sl-menu'); }

    bind() {
        this.on('sl-select', event => this.selectOption(event.detail.item.value));
        this.on('sl-input', event => {
            if (event.target === this.customText && this.selected === custom)
                this.applyChange(this.customText.value.trim());
        });
    }

    selectOption(value) {
        this.selected = value;
        this.updateSelection();
        const text = value === custom
            ? this.customText.value.trim() : this.options[value].text;
        this.applyChange(text);
    }

    updateSelection() {
        this.customText.hidden = this.selected !== custom;
        this.trigger.toggleAttribute('data-no-reminder', this.selected === none);
        this.trigger.replaceChildren(this.optionContent(this.options[this.selected]));
        for (const item of this.items) {
            item.checked = item.value === this.selected;
            item.classList.toggle('selected', item.checked);
        }
    }

    optionContent({ label, text }) {
        if (!text) return document.createTextNode(label);
        const content = document.createElement('span');
        const type = document.createElement('strong');
        type.textContent = label;
        const wording = document.createElement('em');
        wording.className = 'text-muted';
        wording.textContent = text;
        content.append(type, wording);
        return content;
    }

    option(value, option) {
        const item = document.createElement('sl-menu-item');
        item.type = 'checkbox';
        item.setAttribute('value', value);
        item.append(this.optionContent(option));
        return item;
    }

    getOptions() {
        const { recommended, options } = this.field.occurrence;
        const current = this.value;
        const variants = [...options];
        if (current && !variants.some(option => option.text === current))
            variants.push({ text: current });
        const entries = variants.map(({ text, type }, index) => {
            const usage = typeLabels[type]?.() ?? L`Current wording`;
            const label = text === recommended ? L`Recommended · ${usage}` : usage;
            return [String(index), { label, text }];
        });
        entries.push([none, { label: L`None`, text: '' }]);
        entries.push([custom, { label: L`Custom wording…` }]);
        return Object.fromEntries(entries);
    }

    renderHelpText() {
        const { line, lineNumber, column, keyword } = this.field.occurrence;
        const mark = document.createElement('strong');
        mark.textContent = keyword;
        this.helpText.append(
            modalL`Line ${lineNumber}:`, ' ', line.slice(0, column),
            mark, line.slice(column + keyword.length)
        );
        this.helpText.id = `reminder-source-${this.field.id}`;
        this.trigger.setAttribute('aria-describedby', this.helpText.id);
    }

    render() {
        this.options = this.getOptions();
        const current = this.value;
        this.selected = Object.keys(this.options).find(key =>
            this.options[key].text === current) ?? none;
        this.innerHTML = `
            <div class="sl-select-field">
                <div class="sl-field__label"></div>
                <sl-dropdown class="select-like" hoist sync="width">
                    <sl-button slot="trigger" size="medium" caret></sl-button>
                    <sl-menu></sl-menu>
                </sl-dropdown>
                <small class="source-line"></small>
                <sl-textarea rows="3" hidden></sl-textarea>
            </div>`;
        this.labelElement.textContent = this.field.label;
        this.renderHelpText();
        this.customText.label = L`Custom reminder text`;
        this.customText.value = current;
        this.menu.append(...Object.entries(this.options).map(([key, option]) =>
            this.option(key, option)));
        this.updateSelection();
    }
}

registerField(ReminderTextChoiceField);
