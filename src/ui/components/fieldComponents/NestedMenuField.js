import FieldComponent from './FieldComponent.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';
import {
    computedMenuIcons, hasMenuIcon, menuPrefixIcon, resolveIconOption
} from './menuIcons.js';

export default class NestedMenuField extends FieldComponent {
    static tagName = 'cm-nested-menu';
    #shownIcons = '';
    eventKey = 'change';

    static matches(field) {
        return field.type === 'nested-menu';
    }

    get select() {
        return this.querySelector('ltc-select');
    }

    get options() {
        return this.field.options ?? [];
    }

    get computedIcons() {
        return computedMenuIcons(this.options, this.model.resolved);
    }

    setModelAndField(model, field) {
        super.setModelAndField(model, field);
        this.watch('computedIcons', model, '', () => this.refreshIcons());
    }

    refreshIcons() {
        if (this.computedIcons !== this.#shownIcons) this.render();
    }

    iconOf(option) {
        const face = this.model.resolved;
        return menuPrefixIcon(resolveIconOption(option, this.options, face), face);
    }

    renderItem(element, option) {
        element.value = option.id ?? '';
        if (element.localName === 'ltc-menu-item' && !option.items)
            element.type = 'radio';
        element.innerHTML = `${this.iconOf(option.items?.[0] ?? option)}${option.name}`;
    }

    render() {
        const { options } = this;
        this.#shownIcons = this.computedIcons;
        const select = document.createElement('ltc-select');
        select.size = 'small';
        select.label = this.field.label ?? '';
        select.placeholder = 'No Selection';
        select.classList.toggle('has-icons', options.some(hasMenuIcon));
        select.provision({
            items: options,
            render: (element, option) => this.renderItem(element, option),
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
