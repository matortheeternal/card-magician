import ReactiveComponent from '../ReactiveComponent.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';
import { quoteQueryValue } from '../../../domain/artLibrary/artQuery.js';

const L = localize('art-artist-list');

function matchCountLabel(count) {
    return count === 1 ? L`1 matching work` : L`${count.toLocaleString()} matching works`;
}

function renderSample({ key, imageUrl, description }) {
    return `<button data-click-action="select" data-dblclick-action="preview"
        data-key="${esc(key)}" title="${esc(description)}">
        <img src="${esc(imageUrl)}" alt="${esc(description)}" loading="lazy">
    </button>`;
}

function renderArtist({ name, matches, samples }) {
    return `<li>
        <header>
            <strong>${escapeHTML(name)}</strong>
            <small class="text-muted">${matchCountLabel(matches)}</small>
            <ltc-button size="small" data-click-action="searchArtist"
                data-artist="${esc(name)}">
                <ltc-icon name="search" data-slot="prefix"></ltc-icon>
                ${L`Search their work`}
            </ltc-button>
        </header>
        <div class="art-samples">${samples.map(renderSample).join('')}</div>
    </li>`;
}

export default class ArtArtistList extends ReactiveComponent {
    #artists = [];

    connectedCallback() {
        this.handleEvents('click', {
            select: ({ target }) => {
                const asset = this.findSample(target);
                this.emit('cm-art-selection-change', { assets: [asset] });
            },
            searchArtist: ({ target }) => {
                const { artist } = target.closest('[data-artist]').dataset;
                const query = `a:${quoteQueryValue(artist)}`;
                this.emit('cm-art-discover-query', { query });
            }
        });
        this.handleEvents('dblclick', {
            preview: ({ target }) => {
                this.emit('cm-art-preview', { asset: this.findSample(target) });
            }
        });
    }

    findSample(target) {
        const { key } = target.closest('[data-key]').dataset;
        const samples = this.#artists.flatMap(artist => artist.samples);
        return samples.find(sample => sample.key === key);
    }

    show(artists) {
        if (artists === this.#artists) return;
        this.#artists = artists;
        this.innerHTML = `<ol>${artists.map(renderArtist).join('')}</ol>`;
    }
}

customElements.define('cm-art-artist-list', ArtArtistList);
