import './MenuHotkey.js';

function resolveItems(menu) {
    const { items } = menu;
    return typeof items === 'function' ? items() : items;
}

export default class MenuRenderer {
    createDivider() {
        const divider = document.createElement('ltc-divider');
        divider.style.setProperty('--ltc-divider-spacing', '0.5rem');
        return divider;
    }

    createNestedMenu(parent, menu) {
        parent.setAttribute('data-has-submenu', '');
        resolveItems(menu).forEach(item => {
            const itemElement = item.isDivider
                ? this.createDivider()
                : this.createMenuItem(item);
            itemElement.dataset.slot = 'submenu';
            parent.appendChild(itemElement);
        });
    }

    createMenuItem(item) {
        const menuItem = document.createElement('ltc-menu-item');
        menuItem.value = item.value;
        menuItem.addEventListener('click', item.action);
        menuItem.innerHTML = (
            `<div class="menu-item">
                <div>${item.label}</div>
            </div>`
        );
        if (item.binding) {
            const hotkey = document.createElement('cm-menu-hotkey');
            hotkey.binding = item.binding;
            menuItem.firstElementChild.append(hotkey);
        }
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
        const menuElement = document.createElement('ltc-menu');
        this.appendChildren(menuElement, resolveItems(menu));
        return menuElement;
    }
}
