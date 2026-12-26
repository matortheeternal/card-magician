import FieldComponent from './FieldComponent.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';
import { hasMenuIcon, menuPrefixIcon } from './menuIcons.js';

function resolveOption(selectedId, options) {
    if (!selectedId || !Array.isArray(options)) return null;
    for (const option of options) {
        if (option.id === selectedId) return option;
        if (!option.items) continue;
        const found = resolveOption(selectedId, option.items);
        if (found) return found;
    }
    return null;
}

function renderItem(element, option) {
    element.value = option.id ?? '';
    if (element.localName === 'ltc-menu-item' && !option.items)
        element.type = 'radio';
    const iconOption = option.items ? option.items[0] : option;
    element.innerHTML = `${menuPrefixIcon(iconOption)}${option.name}`;
}

export default class NestedMenuField extends FieldComponent {
    static tagName = 'cm-nested-menu';
    eventKey = 'change';

    static matches(field) {
        return field.type === 'nested-menu';
    }

    get select() {
        return this.querySelector('ltc-select');
    }

    get prefixIcon() {
        return this.querySelector('.nested-menu-icon');
    }

    render() {
        const options = this.field.options ?? [];
        const select = document.createElement('ltc-select');
        select.size = 'small';
        select.label = this.field.label ?? '';
        select.placeholder = 'No Selection';
        select.classList.toggle('has-icons', options.some(hasMenuIcon));
        const prefix = document.createElement('span');
        prefix.className = 'nested-menu-icon';
        prefix.dataset.slot = 'prefix';
        prefix.hidden = true;
        select.append(prefix);
        select.provision({
            items: options,
            render: renderItem,
            isDivider: option => Boolean(option.separator)
        });
        this.replaceChildren(select);
        this.loadValue();
    }

    inputValue(value) {
        this.select.value = value;
        this.select.dispatchEvent(new Event(this.eventKey, { bubbles: true }));
    }

    loadValue() {
        if (!this.select) return;
        const value = this.value?.id || this.value || '';
        this.select.value = value;
        const selected = resolveOption(value, this.field.options);
        const icon = menuPrefixIcon(selected);
        if (!this.prefixIcon) return;
        this.prefixIcon.innerHTML = icon;
        this.prefixIcon.hidden = !icon;
    }
}

registerField(NestedMenuField);
