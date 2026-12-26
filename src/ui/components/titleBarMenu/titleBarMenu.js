import ReactiveComponent from '../ReactiveComponent.js';
import MenuRenderer from '../../menus/MenuRenderer.js';
import { emit } from '../../../shared/htmlUtils.js';

export default class TitleBarMenu extends ReactiveComponent {
    #menu;
    #renderer = new MenuRenderer();

    connectedCallback() {
        this.render();
    }

    set menu(newValue) {
        this.#menu = newValue;
        this.setAttribute('data-menu-id', newValue.id);
        this.watch('menu', newValue, '', () => this.render());
    }

    get menu() {
        return this.#menu;
    }

    createTrigger(dropdown, title, badge = null) {
        const trigger = document.createElement('ltc-button');
        trigger.addEventListener('mouseenter', () => {
            emit(this, 'trigger-enter', trigger);
        });
        trigger.size = 'small';
        trigger.dataset.slot = 'trigger';
        trigger.textContent = title;
        if (badge?.text) {
            const badgeEl = document.createElement('ltc-badge');
            badgeEl.pill = true;
            badgeEl.color = badge.color || badge.variant || 'primary';
            badgeEl.textContent = String(badge.text);
            badgeEl.style.marginInlineStart = '0.35rem';
            trigger.appendChild(badgeEl);
        }
        dropdown.appendChild(trigger);
    }

    renderMenu(dropdown) {
        const container = dropdown.querySelector(
            ':scope > ltc-popup > [popover] > [data-slot="body"]'
        ) ?? dropdown;
        container.querySelector('ltc-menu')?.remove();
        const menu = this.#renderer.render(this.menu);
        menu.addEventListener('ltc-select', event => {
            if (event.detail.item.hasAttribute('data-has-submenu'))
                event.stopPropagation();
        });
        container.appendChild(menu);
    }

    render() {
        this.innerHTML = '';
        const dropdown = document.createElement('ltc-dropdown');
        this.createTrigger(dropdown, this.menu.title, this.menu.badge);
        this.renderMenu(dropdown);
        dropdown.addEventListener('ltc-show', event => {
            if (event.target === dropdown) this.renderMenu(dropdown);
        });
        this.appendChild(dropdown);
    }
}

customElements.define('title-bar-menu', TitleBarMenu);
