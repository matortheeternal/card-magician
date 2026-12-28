import ReactiveComponent from '../ReactiveComponent.js';
import { esc } from '../../../shared/htmlUtils.js';
import { artViewPreferences, THUMBNAIL_SIZES } from './artViewPreferences.js';

const L = localize('art-thumbnail-size');

export default class ArtThumbnailSize extends ReactiveComponent {
    get range() { return this.querySelector('ltc-range'); }

    connectedCallback() {
        this.render();
        this.range.tooltipFormatter = value => `${value}px`;
        this.range.addEventListener('input', () => {
            void artViewPreferences.setThumbnailSize(this.range.value);
        });
        this.watch('size', artViewPreferences, 'thumbnailSize', () => {
            this.range.value = artViewPreferences.thumbnailSize;
        });
    }

    render() {
        const { min, max, step } = THUMBNAIL_SIZES;
        this.title = L`Ctrl + mouse wheel over the images also changes their size`;
        this.innerHTML = `
            <ltc-range size="small" label="${esc(L`Thumbnail size`)}"
                label-position="start" min="${min}" max="${max}"
                step="${step}" value="${artViewPreferences.thumbnailSize}"></ltc-range>`;
    }
}

customElements.define('cm-art-thumbnail-size', ArtThumbnailSize);
