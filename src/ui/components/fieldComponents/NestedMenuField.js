import FieldComponent from './FieldComponent.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';
import { hasMenuIcon, menuPrefixIcon } from './menuIcons.js';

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

    render() {
        const options = this.field.options ?? [];
        const select = document.createElement('ltc-select');
        select.size = 'small';
        select.label = this.field.label ?? '';
        select.placeholder = 'No Selection';
        select.classList.toggle('has-icons', options.some(hasMenuIcon));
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
        this.select.value = this.value?.id || this.value || '';
    }
}

registerField(NestedMenuField);
