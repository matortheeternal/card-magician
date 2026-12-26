import ReactiveComponent from '../ReactiveComponent.js';
import '../artLibraryView/ArtLibraryView.js';
import '../artDiscover/ArtDiscover.js';

const L = localize('art-workspace');

export default class ArtWorkspace extends ReactiveComponent {
    get modeSwitch() { return this.querySelector('.art-modes'); }
    get views() { return [...this.querySelectorAll('[data-mode]')]; }
    get discoverView() { return this.querySelector('cm-art-discover'); }
    get workspaceTabs() { return document.querySelector('#workspace-tabs'); }
    get activeView() {
        return this.querySelector(`[data-mode="${this.modeSwitch.value}"]`);
    }

    connectedCallback() {
        this.render();
        this.modeSwitch.addEventListener('change', () => this.showMode());
    }

    render() {
        this.innerHTML = `
            <header>
                <ltc-radio-group class="art-modes" size="small" value="library">
                    <ltc-radio variant="button" value="library">${L`Library`}</ltc-radio>
                    <ltc-radio variant="button" value="discover">
                        ${L`Discover`}
                    </ltc-radio>
                </ltc-radio-group>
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
        this.workspaceTabs.value = 'art';
        void this.discoverView.startSearch(query);
    }

    activate() {
        void this.activeView.activate();
    }
}

customElements.define('cm-art-workspace', ArtWorkspace);
