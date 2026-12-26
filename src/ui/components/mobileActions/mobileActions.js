import ReactiveComponent from '../ReactiveComponent.js';
import mobileActionsHtml from './mobileActions.html.js';
import {
    hasActiveState, popAllStates, popState
} from '../../systems/navigationSystem.js';
import { executeAction } from '../../systems/actionSystem.js';

export default class MobileActions extends ReactiveComponent {
    showingMenu = false;

    connectedCallback() {
        this.render();
        this.bind();
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this.mobileMenu?.remove();
    }

    bind() {
        this.handleEvents('click', {
            back: () => this.onBackClick(),
            home: () => this.onHomeClick(),
            menu: () => this.onMenuClick(),
        });
    }

    onBackClick() {
        log('user').info('Back touch');
        if (this.showingMenu) return this.closeMenu();
        if (hasActiveState()) popState();
    }

    onHomeClick() {
        log('user').info('Home touch');
        if (this.showingMenu) this.closeMenu();
        if (hasActiveState()) return popAllStates();
        const tabs = document.querySelector('#workspace-tabs');
        const activePanel = tabs?.value;
        if (activePanel && activePanel !== 'cards') {
            tabs.value = 'cards';
            return;
        }
        void executeAction('return-to-start-screen');
    }

    onMenuClick() {
        log('user').info('Menu touch');
        if (this.showingMenu) return this.closeMenu();
        this.showingMenu = true;
        this.mobileMenu.hidden = false;
        this.mobileMenu.scrollTop = 0;
    }

    closeMenu() {
        if (!this.showingMenu) return;
        this.showingMenu = false;
        this.mobileMenu.hidden = true;
    }

    renderMenu() {
        this.mobileMenu = document.createElement('cm-mobile-menu');
        this.mobileMenu.addEventListener('cm-mobile-menu-select', () => this.closeMenu());
        this.mobileMenu.hidden = true;
        document.body.prepend(this.mobileMenu);
    }

    render() {
        this.innerHTML = mobileActionsHtml;
        this.renderMenu();
    }
}

customElements.define('cm-mobile-actions', MobileActions);
