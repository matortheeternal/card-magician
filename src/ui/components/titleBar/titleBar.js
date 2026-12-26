import ReactiveComponent from '../ReactiveComponent.js';
import { workspaceMenus } from '../../menus/workspaceMenus.js';
import platform from '../../../shared/platformAdapter.js';

const L = localize('titleBar');

export default class TitleBar extends ReactiveComponent {
    openMenu = null;

    connectedCallback() {
        this.render();
        this.bind();
    }

    bind() {
        this.handleEvents('click', {
            showErrors: () => {},
            joinDiscord: () => platform.openUrl('https://discord.gg/abAeJKNhKt'),
            openKofi: () => platform.openUrl('https://ko-fi.com/mator')
        });
        this.addEventListener('ltc-hide', event => this.onMenuHide(event));
        this.addEventListener('ltc-show', event => this.onMenuShow(event));
        this.addEventListener('trigger-enter', event => this.onTriggerEnter(event));
    }

    get menusContainer() {
        return this.querySelector('.menus-container');
    }

    renderMenus() {
        workspaceMenus.forEach(menu => {
            const menuElement = document.createElement('title-bar-menu');
            menuElement.menu = menu;
            this.menusContainer.appendChild(menuElement);
        });
    }

    render() {
        this.innerHTML = (
            `<div class="menus-container"></div>
            <div class="actions-container">
                <cm-errors-dropdown></cm-errors-dropdown>
                <ltc-button
                    size="small"
                    class="discord-button"
                    title="${L`Join the Discord!`}"
                    data-click-action="joinDiscord"
                >
                    <ltc-icon data-slot="prefix" name="discord"></ltc-icon>
                    <span class="button-label">${L`Join the Discord!`}</span>
                </ltc-button>
                <ltc-button
                    size="small"
                    class="support-button"
                    title="${L`Support this project`}"
                    data-click-action="openKofi"
                >
                    <ltc-icon data-slot="prefix" name="heart"></ltc-icon>
                    <span class="button-label">${L`Support this project`}</span>
                </ltc-button>
            </div>`
        );
        this.renderMenus();
    }

    onMenuHide(event) {
        const menu = event.target;
        menu.classList.remove('menu-active');
        if (this.openMenu === menu) this.openMenu = null;
    }

    onMenuShow(event) {
        const menu = event.target;
        if (this.openMenu && this.openMenu !== menu)
            this.openMenu.hide();

        this.openMenu = menu;
        menu.classList.add('menu-active');
    }

    onTriggerEnter(event) {
        const menu = event.detail.closest('ltc-dropdown');
        if (!this.openMenu || this.openMenu === menu) return;
        this.openMenu.hide();
        menu.show();
    }
}

customElements.define('cm-title-bar', TitleBar);
