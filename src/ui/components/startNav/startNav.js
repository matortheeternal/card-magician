import {
    knownUpdateCount, onKnownUpdatesChanged
} from '../../../domain/extensions/updateAvailability.js';
import { getStartTabs } from '../startScreen/startTabs.js';

const L = localize('start-nav');

export default class StartNav extends ReactiveComponent {
    #resizeObserver = null;

    connectedCallback() {
        this.render();
        this.bind();
        this.updateExtensionsLabel();
        this.unwatchUpdates = onKnownUpdatesChanged(() => this.updateExtensionsLabel());
        this.#resizeObserver = new ResizeObserver(() => this.updateScrollHints());
        this.#resizeObserver.observe(this.nav);
        this.updateScrollHints();
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this.unwatchUpdates();
        this.#resizeObserver?.disconnect();
    }

    get nav() {
        return this.querySelector('nav');
    }

    get extensionsButton() {
        return this.querySelector('[data-tab-id="extensions"]');
    }

    updateExtensionsLabel() {
        const count = knownUpdateCount();
        const { label } = getStartTabs().find(tab => tab.id === 'extensions');
        this.extensionsButton.textContent = count ? L`${label} (${count})` : label;
        this.updateScrollHints();
    }

    get tabButtons() {
        return this.querySelectorAll('button[data-tab-id]');
    }

    updateScrollHints() {
        const { nav } = this;
        if (!nav) return;
        const canScrollLeft = nav.scrollLeft > 1;
        const canScrollRight = nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1;
        nav.toggleAttribute('data-fade-left', canScrollLeft);
        nav.toggleAttribute('data-fade-right', canScrollRight);
    }

    bind() {
        this.handleEvents('click', {
            selectTab: event => {
                this.selectTab(event.target.closest('[data-tab-id]').dataset.tabId);
            }
        });
        this.nav.addEventListener('scroll', () => this.updateScrollHints(), {
            passive: true
        });
    }

    markSelected(tabId) {
        for (const button of this.tabButtons) {
            const selected = button.dataset.tabId === tabId;
            button.setAttribute('aria-current', String(selected));
            if (selected) {
                button.scrollIntoView({
                    behavior: 'smooth', block: 'nearest', inline: 'nearest'
                });
            }
        }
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
