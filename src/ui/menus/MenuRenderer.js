import { watch } from '../../shared/reactivity.js';

function resolveItems(menu) {
    return menu.items.constructor === Function ? menu.items() : menu.items;
}

export default class MenuRenderer {
    #unwatchers = [];

    createDivider() {
        const divider = document.createElement('sl-divider');
        divider.style.setProperty('--spacing', '0.5rem');
        return divider;
    }

    createNestedMenu(parent, menu) {
        parent.setAttribute('data-has-submenu', '');
        const menuElement = this.render(menu);
        menuElement.setAttribute('slot', 'submenu');
        parent.appendChild(menuElement);
    }

    createMenuItem(item) {
        const menuItem = document.createElement('sl-menu-item');
        menuItem.value = item.value;
        menuItem.addEventListener('click', item.action);
        menuItem.innerHTML = (
            `<div class="menu-item">
                <div>${item.label}</div>
                ${item.hotkey ? `<kbd>${item.hotkey}</kbd>` : ''}
            </div>`
        );
        if (item.items) this.createNestedMenu(menuItem, item);
        return menuItem;
    }

    appendChildren(element, items) {
        items.forEach(item => {
            const itemElement = item.isDivider
                ? this.createDivider()
                : this.createMenuItem(item);
            element.appendChild(itemElement);
        });
    }

    render(menu) {
        const menuElement = document.createElement('sl-menu');
        const items = resolveItems(menu);
        this.#unwatchers.push(watch(items, '', () => {
            menuElement.replaceChildren();
            this.appendChildren(menuElement, items);
        }));
        this.appendChildren(menuElement, items);
        return menuElement;
    }

    dispose() {
        for (const unwatch of this.#unwatchers) unwatch();
        this.#unwatchers = [];
    }
}
