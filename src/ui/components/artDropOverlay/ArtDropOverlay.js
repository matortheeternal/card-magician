import ReactiveComponent from '../ReactiveComponent.js';

const L = localize('art-drop-overlay');
const HTTP_URL = /^https?:\/\//i;
const URL_TYPES = ['text/uri-list', 'text/plain'];

function isImageDrag({ dataTransfer }) {
    return dataTransfer.types.includes('Files')
        || dataTransfer.types.includes('text/uri-list');
}

function droppedUrl(dataTransfer) {
    return URL_TYPES
        .map(type => dataTransfer.getData(type).split('\n')[0].trim())
        .find(value => HTTP_URL.test(value));
}

export default class ArtDropOverlay extends ReactiveComponent {
    #depth = 0;

    get dropTarget() { return this.parentElement; }

    connectedCallback() {
        this.hidden = true;
        this.innerHTML = `
            <ltc-icon name="image"></ltc-icon>
            <strong>${L`Drop an image to find similar art`}</strong>`;
        this.bind();
    }

    bind() {
        const listen = (eventName, handler) => {
            this.dropTarget.addEventListener(eventName, event => {
                if (isImageDrag(event)) handler(event);
            });
        };
        listen('dragenter', () => this.enter());
        listen('dragover', event => event.preventDefault());
        listen('dragleave', () => this.leave());
        listen('drop', event => this.drop(event));
    }

    enter() {
        this.#depth++;
        this.hidden = false;
    }

    leave() {
        this.#depth = Math.max(0, this.#depth - 1);
        this.hidden = this.#depth === 0;
    }

    drop(event) {
        event.preventDefault();
        this.#depth = 0;
        this.hidden = true;
        const { files } = event.dataTransfer;
        const file = [...files].find(({ type }) => type.startsWith('image/'));
        if (file) return this.emit('cm-art-search-image', { file });
        const url = droppedUrl(event.dataTransfer);
        if (url) this.emit('cm-art-search-image-url', { url });
    }
}

customElements.define('cm-art-drop-overlay', ArtDropOverlay);
