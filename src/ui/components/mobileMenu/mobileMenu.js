import ReactiveComponent from '../ReactiveComponent.js';
import { workspaceMenus } from '../../menus/workspaceMenus.js';

export default class MobileMenu extends ReactiveComponent {
    connectedCallback() {
        this.render();
    }

    get items() {
        const items = [];
        workspaceMenus.forEach((menu, index) => {
            if (index > 0) items.push(menu.DIVIDER);
            menu.items.forEach(item => {
                if (item.desktopOnly || item.isDivider) return;
                items.push(item);
            });
        });
        return items;
    }

    createDivider() {
        const divider = document.createElement('ltc-divider');
        divider.style.setProperty('--ltc-divider-spacing', '0.5rem');
        return divider;
    }

    createMenuItem(item) {
        const menuItem = document.createElement('ltc-menu-item');
        menuItem.value = item.value;
        menuItem.addEventListener('click', () => {
            this.emit('cm-mobile-menu-select');
            item.action();
        });
        menuItem.innerText = item.label;
        return menuItem;
    }

    render() {
        this.innerHTML = '';
        const menuElement = document.createElement('ltc-menu');
        this.items.forEach(item => {
            const itemElement = item.isDivider
                ? this.createDivider()
                : this.createMenuItem(item);
            menuElement.appendChild(itemElement);
        });
        this.appendChild(menuElement);
    }
}

customElements.define('cm-mobile-menu', MobileMenu);
