import {
    knownUpdateCount, onKnownUpdatesChanged
} from '../../../domain/extensions/updateAvailability.js';
import { getStartTabs } from '../startScreen/startTabs.js';

const L = localize('start-nav');

export default class StartNav extends ReactiveComponent {
    connectedCallback() {
        this.render();
        this.bind();
        this.updateExtensionsLabel();
        this.unwatchUpdates = onKnownUpdatesChanged(() => this.updateExtensionsLabel());
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this.unwatchUpdates();
    }

    get extensionsButton() {
        return this.querySelector('[data-tab-id="extensions"]');
    }

    updateExtensionsLabel() {
        const count = knownUpdateCount();
        const { label } = getStartTabs().find(tab => tab.id === 'extensions');
        this.extensionsButton.textContent = count ? L`${label} (${count})` : label;
    }

    get tabButtons() {
        return this.querySelectorAll('button[data-tab-id]');
    }

    bind() {
        this.handleEvents('click', {
            selectTab: event => {
                this.selectTab(event.target.closest('[data-tab-id]').dataset.tabId);
            }
        });
    }

    markSelected(tabId) {
        for (const button of this.tabButtons)
            button.setAttribute('aria-current', String(button.dataset.tabId === tabId));
    }

    selectTab(tabId) {
        this.markSelected(tabId);
        this.emit('cm-start-nav-select', { tabId });
    }

    renderTab(tab) {
        return (
            `<button type="button" class="plain-button" data-click-action="selectTab"
                data-tab-id="${tab.id}">${tab.label}</button>`
        );
    }

    render() {
        const tabs = getStartTabs().map(tab => this.renderTab(tab));
        this.innerHTML = `<nav aria-label="${L`Start`}">${tabs.join('')}</nav>`;
    }
}

customElements.define('cm-start-nav', StartNav);
