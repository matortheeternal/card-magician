import ReactiveComponent from '../ReactiveComponent.js';

const L = localize('art-preview-dialog');

async function loadImage(url) {
    const image = new Image();
    image.alt = '';
    image.src = url;
    await image.decode();
    return image;
}

export default class ArtPreviewDialog extends ReactiveComponent {
    #requested = null;

    get dialog() { return this.querySelector('ltc-dialog'); }
    get frame() { return this.querySelector('.art-preview-frame'); }

    connectedCallback() {
        this.innerHTML = `
            <ltc-dialog light-dismiss>
                <div class="art-preview-frame"></div>
            </ltc-dialog>`;
        this.on('ltc-after-hide', () => this.frame.replaceChildren());
    }

    async show(asset) {
        this.#requested = asset;
        try {
            const image = await loadImage(asset.imageUrl);
            if (asset === this.#requested) this.open(asset, image);
        } catch (error) {
            log('art-library').warn(`Could not preview ${asset.imageUrl}`, error);
            toast.warning(L`The image could not be loaded.`);
        }
    }

    open(asset, image) {
        this.dialog.label = asset.displayName || L`Untitled`;
        this.frame.replaceChildren(image);
        void this.dialog.show();
    }
}

customElements.define('cm-art-preview-dialog', ArtPreviewDialog);
