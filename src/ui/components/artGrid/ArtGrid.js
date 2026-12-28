import ReactiveComponent from '../ReactiveComponent.js';
import { libraryTilePresenter } from './libraryTilePresenter.js';

function createText(tagName, className) {
    const element = document.createElement(tagName);
    element.className = className;
    return element;
}

function createActionButton({ id, icon, label }) {
    const button = document.createElement('ltc-button');
    button.variant = 'icon';
    button.setAttribute('aria-label', label);
    button.title = label;
    button.dataset.tileAction = id;
    const iconEl = document.createElement('ltc-icon');
    iconEl.name = icon;
    button.append(iconEl);
    return button;
}

function createActions(actions) {
    const container = document.createElement('div');
    container.className = 'art-tile-actions';
    container.append(...actions.map(createActionButton));
    return container;
}

function showText(element, text) {
    element.textContent = text;
    element.hidden = !text;
}

function createTile(asset, actions) {
    const tile = document.createElement('div');
    tile.className = 'art-tile';
    tile.setAttribute('role', 'option');
    tile.asset = asset;
    const image = document.createElement('img');
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    tile.append(
        image, createText('small', 'art-badge'), createText('div', 'art-caption'),
        createText('small', 'art-subcaption text-muted')
    );
    if (actions.length) tile.append(createActions(actions));
    return tile;
}

export default class ArtGrid extends ReactiveComponent {
    presenter = libraryTilePresenter;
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
        this.on('contextmenu', event => this.onContextMenu(event));
        this.on('keydown', event => this.onKeyDown(event));
        this.addEventListener('error', event => this.onImageError(event), true);
    }

    get selection() {
        return this.#assets.filter(asset => this.#selected.has(asset));
    }

    show(assets, unmatched = new Set()) {
        this.#assets = assets;
        this.arrange(assets.map(asset => {
            const tile = this.tileFor(asset);
            tile.classList.toggle('art-tile-unmatched', unmatched.has(asset));
            return tile;
        }));
        const visible = new Set(assets);
        const pruned = [...this.#selected].filter(asset => visible.has(asset));
        if (pruned.length !== this.#selected.size) this.select(pruned);
    }

    arrange(tiles) {
        const wanted = new Set(tiles);
        for (const child of [...this.children])
            if (!wanted.has(child)) child.remove();
        let next = this.firstElementChild;
        for (const tile of tiles) {
            if (tile !== next) {
                this.insertBefore(tile, next);
                continue;
            }
            next = next.nextElementSibling;
        }
    }

    tileFor(asset) {
        const key = this.presenter.key(asset);
        const tile = this.#tiles.get(key) ?? createTile(asset, this.presenter.actions);
        this.#tiles.set(key, tile);
        tile.asset = asset;
        tile.title = this.presenter.tooltip(asset);
        tile.querySelector('.art-caption').textContent = this.presenter.caption(asset);
        showText(tile.querySelector('.art-subcaption'), this.presenter.subcaption(asset));
        showText(tile.querySelector('.art-badge'), this.presenter.badge(asset));
        tile.setAttribute('aria-selected', String(this.#selected.has(asset)));
        this.showThumbnail(tile);
        return tile;
    }

    showThumbnail(tile) {
        const url = this.presenter.thumbnailUrl(tile.asset);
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
        if (!this.presenter.rebuildsThumbnails) return;
        if (!tile || tile.dataset.thumbnailRetried) return;
        tile.dataset.thumbnailRetried = 'true';
        event.target.removeAttribute('src');
        this.#awaitingThumbnails.add(tile);
        this.emit('cm-art-thumbnail-missing', { asset: tile.asset });
    }

    onClick(event) {
        const asset = event.target.closest('.art-tile')?.asset;
        if (!asset) return this.select([]);
        const action = event.target.closest('[data-tile-action]')?.dataset.tileAction;
        if (action) return this.emit('cm-art-tile-action', { action, asset });
        if (event.shiftKey && this.#assets.includes(this.#anchor))
            return this.selectRange(asset);
        this.#anchor = asset;
        if (event.ctrlKey || event.metaKey) return this.toggle(asset);
        this.select([asset]);
    }

    onDoubleClick(event) {
        if (event.target.closest('[data-tile-action]')) return;
        const asset = event.target.closest('.art-tile')?.asset;
        if (asset) this.emit('cm-art-preview', { asset });
    }

    onContextMenu(event) {
        const asset = event.target.closest('.art-tile')?.asset;
        if (!asset) return;
        event.preventDefault();
        if (!this.#selected.has(asset)) {
            this.#anchor = asset;
            this.select([asset]);
        }
        this.emit('cm-art-context-menu', { x: event.clientX, y: event.clientY });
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
