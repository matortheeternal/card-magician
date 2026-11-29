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

    createTrigger(dropdown, title) {
        const trigger = document.createElement('sl-button');
        trigger.addEventListener('mouseenter', () => {
            emit(this, 'trigger-enter', trigger);
        });
        trigger.size = 'small';
        trigger.slot = 'trigger';
        trigger.textContent = title;
        dropdown.appendChild(trigger);
    }

    renderMenu(dropdown) {
        dropdown.querySelector('sl-menu')?.remove();
        const menu = this.#renderer.render(this.menu);
        menu.addEventListener('sl-select', event => {
            if (event.detail.item.hasAttribute('data-has-submenu'))
                event.stopPropagation();
        });
        dropdown.appendChild(menu);
    }

    render() {
        this.innerHTML = '';
        const dropdown = document.createElement('sl-dropdown');
        this.createTrigger(dropdown, this.menu.title);
        this.renderMenu(dropdown);
        dropdown.addEventListener('sl-show', event => {
            if (event.target === dropdown) this.renderMenu(dropdown);
        });
        this.appendChild(dropdown);
    }
}

customElements.define('title-bar-menu', TitleBarMenu);
