import ReactiveComponent from '../ReactiveComponent.js';
import { artLibrary } from '../../../domain/artLibrary/ArtLibrary.js';

function createTile(asset) {
    const tile = document.createElement('figure');
    tile.className = 'art-tile';
    tile.setAttribute('role', 'option');
    tile.asset = asset;
    const image = document.createElement('img');
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    const caption = document.createElement('figcaption');
    tile.append(image, caption);
    return tile;
}

export default class ArtGrid extends ReactiveComponent {
    #tiles = new Map();
    #awaitingThumbnails = new Set();
    #assets = [];
    #selected = new Set();
    #anchor = null;

    connectedCallback() {
        this.tabIndex = 0;
        this.setAttribute('role', 'listbox');
        this.setAttribute('aria-multiselectable', 'true');
        this.bind();
    }

    bind() {
        this.on('click', event => this.onClick(event));
        this.on('dblclick', event => this.onDoubleClick(event));
        this.on('keydown', event => this.onKeyDown(event));
        this.addEventListener('error', event => this.onImageError(event), true);
    }

    get selection() {
        return this.#assets.filter(asset => this.#selected.has(asset));
    }

    show(assets) {
        this.#assets = assets;
        this.replaceChildren(...assets.map(asset => this.tileFor(asset)));
        const visible = new Set(assets);
        const pruned = [...this.#selected].filter(asset => visible.has(asset));
        if (pruned.length !== this.#selected.size) this.select(pruned);
    }

    tileFor(asset) {
        const tile = this.#tiles.get(asset.id) ?? createTile(asset);
        this.#tiles.set(asset.id, tile);
        tile.asset = asset;
        tile.title = asset.location;
        tile.querySelector('figcaption').textContent = asset.filename;
        tile.setAttribute('aria-selected', String(this.#selected.has(asset)));
        this.showThumbnail(tile);
        return tile;
    }

    showThumbnail(tile) {
        const url = artLibrary.thumbnailUrl(tile.asset);
        if (!url) {
            this.#awaitingThumbnails.add(tile);
            return;
        }
        this.#awaitingThumbnails.delete(tile);
        const image = tile.querySelector('img');
        if (image.getAttribute('src') !== url) image.src = url;
    }

    refreshThumbnails() {
        for (const tile of [...this.#awaitingThumbnails]) this.showThumbnail(tile);
    }

    onImageError(event) {
        const tile = event.target.closest?.('.art-tile');
        if (!tile || tile.dataset.thumbnailRetried) return;
        tile.dataset.thumbnailRetried = 'true';
        event.target.removeAttribute('src');
        this.#awaitingThumbnails.add(tile);
        this.emit('cm-art-thumbnail-missing', { asset: tile.asset });
    }

    onClick(event) {
        const asset = event.target.closest('.art-tile')?.asset;
        if (!asset) return this.select([]);
        if (event.shiftKey && this.#assets.includes(this.#anchor))
            return this.selectRange(asset);
        this.#anchor = asset;
        if (event.ctrlKey || event.metaKey) return this.toggle(asset);
        this.select([asset]);
    }

    onDoubleClick(event) {
        const asset = event.target.closest('.art-tile')?.asset;
        if (asset) this.emit('cm-art-open', { asset });
    }

    get keyHandlers() {
        return {
            a: event => this.selectAll(event),
            Escape: () => this.select([]),
            Delete: () => this.requestTrash()
        };
    }

    onKeyDown(event) {
        if (this.keyHandlers[event.key]?.(event)) event.preventDefault();
    }

    selectAll(event) {
        if (!event.ctrlKey && !event.metaKey) return false;
        return this.select(this.#assets);
    }

    requestTrash() {
        if (!this.#selected.size) return false;
        this.emit('cm-art-trash');
        return true;
    }

    toggle(asset) {
        const selected = new Set(this.#selected);
        if (!selected.delete(asset)) selected.add(asset);
        this.select([...selected]);
    }

    selectRange(asset) {
        const from = this.#assets.indexOf(this.#anchor);
        const to = this.#assets.indexOf(asset);
        const [start, end] = [Math.min(from, to), Math.max(from, to)];
        this.select(this.#assets.slice(start, end + 1));
    }

    select(assets) {
        this.#selected = new Set(assets);
        for (const tile of this.children)
            tile.setAttribute('aria-selected', String(this.#selected.has(tile.asset)));
        this.emit('cm-art-selection-change', { assets: this.selection });
        return true;
    }
}

customElements.define('cm-art-grid', ArtGrid);
