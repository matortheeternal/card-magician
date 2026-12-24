import ReactiveComponent from '../ReactiveComponent.js';
import '../artLibraryView/ArtLibraryView.js';
import '../artDiscover/ArtDiscover.js';

const L = localize('art-workspace');

export default class ArtWorkspace extends ReactiveComponent {
    get modeSwitch() { return this.querySelector('.art-modes'); }
    get views() { return [...this.querySelectorAll('[data-mode]')]; }
    get discoverView() { return this.querySelector('cm-art-discover'); }
    get workspaceTabs() { return this.closest('#workspace-tabs'); }
    get activeView() {
        return this.querySelector(`[data-mode="${this.modeSwitch.value}"]`);
    }

    connectedCallback() {
        this.render();
        this.modeSwitch.addEventListener('sl-change', () => this.showMode());
    }

    render() {
        this.innerHTML = `
            <header>
                <sl-radio-group class="art-modes" size="small" value="library">
                    <sl-radio-button value="library">${L`Library`}</sl-radio-button>
                    <sl-radio-button value="discover">${L`Discover`}</sl-radio-button>
                </sl-radio-group>
            </header>
            <cm-art-library-view data-mode="library"></cm-art-library-view>
            <cm-art-discover data-mode="discover" hidden></cm-art-discover>`;
    }

    showMode() {
        for (const view of this.views) view.hidden = view !== this.activeView;
        this.activate();
    }

    discover(query) {
        this.modeSwitch.value = 'discover';
        this.showMode();
        this.workspaceTabs.show('art');
        void this.discoverView.startSearch(query);
    }

    activate() {
        void this.activeView.activate();
    }
}

customElements.define('cm-art-workspace', ArtWorkspace);
