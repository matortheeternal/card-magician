import ReactiveComponent from '../ReactiveComponent.js';
import '../artLibraryView/ArtLibraryView.js';

export default class ArtWorkspace extends ReactiveComponent {
    get libraryView() { return this.querySelector('cm-art-library-view'); }

    connectedCallback() {
        this.render();
    }

    render() {
        this.innerHTML = '<cm-art-library-view></cm-art-library-view>';
    }

    activate() {
        this.libraryView.activate();
    }
}

customElements.define('cm-art-workspace', ArtWorkspace);
