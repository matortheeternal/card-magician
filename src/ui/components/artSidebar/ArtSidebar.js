import ReactiveComponent from '../ReactiveComponent.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';
import { quoteQueryValue } from '../../../domain/artLibrary/artQuery.js';
import { artTagPool } from '../../../domain/artLibrary/artTagPool.js';
import { artTagGroupLabel } from '../fieldComponents/artTagGroupLabels.js';

const L = localize('art-sidebar');

function renderQueryButton(label, query, count, hint = '') {
    return `<button class="plain-button" data-click-action="query"
        data-query="${esc(query)}" title="${esc(hint)}">
        <span>${escapeHTML(label)}</span>
        <small class="text-muted">${count}</small>
    </button>`;
}

function renderQueryItem(label, query, count, hint = '') {
    return `<li>${renderQueryButton(label, query, count, hint)}</li>`;
}

function renderIconButton(name, label, action, rootId) {
    return `<sl-tooltip content="${esc(label)}">
        <sl-icon-button name="${name}" label="${esc(label)}"
            data-click-action="${action}" data-root-id="${esc(rootId)}"></sl-icon-button>
    </sl-tooltip>`;
}

function renderOfflineIcon() {
    const label = L`This folder is unavailable. Its images are kept until it returns.`;
    return `<sl-tooltip content="${esc(label)}">
        <sl-icon name="exclamation-triangle" label="${esc(label)}"></sl-icon>
    </sl-tooltip>`;
}

function renderRoot(library, root) {
    const query = `in:${quoteQueryValue(root.name)}`;
    return `<li class="art-root" title="${esc(root.path)}" data-root-id="${esc(root.id)}">
        ${renderQueryButton(root.name, query, library.assetsOf(root).length)}
        ${root.isOffline ? renderOfflineIcon() : ''}
        ${renderIconButton('three-dots-vertical', L`Folder actions`, 'rootMenu', root.id)}
    </li>`;
}

function renderSection(title, items, emptyText, action = '') {
    const content = items.length
        ? `<ul>${items.join('')}</ul>`
        : `<p class="text-muted"><small>${emptyText}</small></p>`;
    return `<section>
        <header><strong>${title}</strong>${action}</header>
        ${content}
    </section>`;
}

function countWhere(assets, predicate) {
    return assets.filter(predicate).length;
}

function renderTagItem(tag, count) {
    const hint = L`Ctrl-click to combine with the current search`;
    return renderQueryItem(tag, `t:${quoteQueryValue(tag)}`, count, hint);
}

function renderTagGroup(id, tags, counts) {
    const items = [];
    for (const tag of tags) {
        const count = counts.get(tag);
        if (count) items.push(renderTagItem(tag, count));
    }
    if (!items.length) return '';
    return `<small class="text-muted">${artTagGroupLabel(id)}</small>
        <ul>${items.join('')}</ul>`;
}

function renderTagSection(library) {
    const counts = new Map(library.tagCounts);
    const groups = artTagPool.groups
        .map(({ id, tags }) => renderTagGroup(id, tags, counts));
    const content = groups.join('').trim()
        || `<p class="text-muted"><small>${L`No tags yet.`}</small></p>`;
    return `<section class="art-tag-groups">
        <header><strong>${L`Tags`}</strong></header>
        ${content}
    </section>`;
}

export default class ArtSidebar extends ReactiveComponent {
    connectedCallback() {
        this.bind();
    }

    bind() {
        this.handleEvents('click', {
            query: event => this.emitAction(event, 'cm-art-query', {
                query: event.target.closest('[data-query]').dataset.query,
                combine: event.ctrlKey || event.metaKey
            }),
            addRoot: () => this.emit('cm-art-add-root'),
            rescan: () => this.emit('cm-art-rescan'),
            rootMenu: event => this.onMenuButton(event)
        });
        this.on('contextmenu', event => this.onContextMenu(event));
    }

    onMenuButton(event) {
        const button = event.target.closest('sl-icon-button');
        this.openRootMenu(event, button.getBoundingClientRect());
    }

    onContextMenu(event) {
        if (!event.target.closest('.art-root')) return;
        event.preventDefault();
        this.openRootMenu(event, new DOMRect(event.clientX, event.clientY));
    }

    openRootMenu(event, { left, bottom }) {
        this.emitAction(event, 'cm-art-root-menu', { x: left, y: bottom });
    }

    emitAction(event, name, detail = {}) {
        const rootId = event.target.closest('[data-root-id]')?.dataset.rootId;
        this.emit(name, { rootId, ...detail });
    }

    update(library, usage) {
        const filters = this.renderFilters(library.assets, usage);
        this.innerHTML = [
            this.renderFolders(library),
            renderSection(L`Show`, filters, ''),
            renderTagSection(library)
        ].join('');
    }

    renderFolders(library) {
        const actions = `<span>
            ${renderIconButton('arrow-clockwise', L`Rescan folders`, 'rescan', '')}
            ${renderIconButton('plus-lg', L`Add folder`, 'addRoot', '')}
        </span>`;
        const items = library.roots.map(root => renderRoot(library, root));
        return renderSection(L`Folders`, items, L`No folders yet.`, actions);
    }

    renderFilters(assets, usage) {
        const untagged = countWhere(assets, asset => asset.isUntagged);
        const uncredited = countWhere(assets, asset => asset.isUncredited);
        const used = countWhere(assets, asset => usage.has(asset.hash));
        return [
            renderQueryItem(L`All images`, '', assets.length),
            renderQueryItem(L`Untagged`, 'is:untagged', untagged),
            renderQueryItem(L`Uncredited`, 'is:uncredited', uncredited),
            renderQueryItem(L`Used in this project`, 'is:used', used),
            renderQueryItem(L`Unused`, 'is:unused', assets.length - used)
        ];
    }
}

customElements.define('cm-art-sidebar', ArtSidebar);
