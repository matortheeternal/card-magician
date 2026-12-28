import ReactiveComponent from '../ReactiveComponent.js';
import '../artLibraryView/ArtLibraryView.js';
import '../artDiscover/ArtDiscover.js';
import '../artPreviewDialog/ArtPreviewDialog.js';
import { artViewPreferences } from '../artThumbnailSize/artViewPreferences.js';
import { keepScrollPlace } from '../artThumbnailSize/keepScrollPlace.js';
import WheelSteps from '../artThumbnailSize/WheelSteps.js';

const L = localize('art-workspace');
const RESULT_VIEWS = ':is(cm-art-grid, cm-art-artist-list)';

export default class ArtWorkspace extends ReactiveComponent {
    #wheelSteps = new WheelSteps();

    get modeSwitch() { return this.querySelector('.art-modes'); }
    get views() { return [...this.querySelectorAll('[data-mode]')]; }
    get discoverView() { return this.querySelector('cm-art-discover'); }
    get previewDialog() { return this.querySelector('cm-art-preview-dialog'); }
    get workspaceTabs() { return document.querySelector('#workspace-tabs'); }
    get resultView() {
        return this.activeView.querySelector(`${RESULT_VIEWS}:not([hidden])`);
    }
    get activeView() {
        return this.querySelector(`[data-mode="${this.modeSwitch.value}"]`);
    }

    connectedCallback() {
        this.render();
        this.modeSwitch.addEventListener('change', () => this.showMode());
        this.on('cm-art-preview', ({ detail }) => {
            void this.previewDialog.show(detail.asset);
        });
        this.on('wheel', event => this.onWheel(event));
        this.watch('thumbnailSize', artViewPreferences, 'thumbnailSize', () => {
            this.applyThumbnailSize();
        });
        this.applyThumbnailSize();
        void artViewPreferences.ready();
    }

    onWheel(event) {
        if (!event.ctrlKey && !event.metaKey) return;
        if (!event.target.closest(RESULT_VIEWS)) return;
        event.preventDefault();
        const steps = this.#wheelSteps.add(event.deltaY);
        if (steps) void artViewPreferences.stepThumbnailSize(steps);
    }

    applyThumbnailSize() {
        const size = `${artViewPreferences.thumbnailSize}px`;
        const resize = () => this.style.setProperty('--art-thumbnail-size', size);
        keepScrollPlace(this.resultView, resize);
        this.discoverView.loadMoreNearEnd();
    }

    render() {
        this.innerHTML = `
            <ltc-radio-group class="art-modes" size="medium" value="library">
                <ltc-radio variant="button" value="library">${L`Library`}</ltc-radio>
                <ltc-radio variant="button" value="discover">${L`Discover`}</ltc-radio>
            </ltc-radio-group>
            <cm-art-library-view data-mode="library"></cm-art-library-view>
            <cm-art-discover data-mode="discover" hidden></cm-art-discover>
            <cm-art-preview-dialog></cm-art-preview-dialog>`;
    }

    showMode() {
        for (const view of this.views) view.hidden = view !== this.activeView;
        this.activate();
    }

    discover(query) {
        this.modeSwitch.value = 'discover';
        this.showMode();
        this.workspaceTabs.value = 'art';
        void this.discoverView.searchFor(query);
    }

    activate() {
        void this.activeView.activate();
    }
}

customElements.define('cm-art-workspace', ArtWorkspace);
