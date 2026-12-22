import ReactiveComponent from '../ReactiveComponent.js';
import platform from '../../../shared/platformAdapter.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';
import { quoteQueryValue } from '../../../domain/artLibrary/artQuery.js';

const L = localize('art-sidebar');

function renderQueryButton(label, query, count) {
    return `<button class="plain-button" data-click-action="query"
        data-query="${esc(query)}">
        <span>${escapeHTML(label)}</span>
        <small class="text-muted">${count}</small>
    </button>`;
}

function renderQueryItem(label, query, count) {
    return `<li>${renderQueryButton(label, query, count)}</li>`;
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
    const openButton = platform.canOpenFilesExternally
        ? renderIconButton('folder2-open', L`Open folder`, 'openRoot', root.id)
        : '';
    return `<li class="art-root" title="${esc(root.path)}">
        ${renderQueryButton(root.name, query, library.assetsOf(root).length)}
        ${root.isOffline ? renderOfflineIcon() : ''}
        ${openButton}
        ${renderIconButton('sliders', L`Conversion policy`, 'editPolicy', root.id)}
        ${renderIconButton('x-lg', L`Remove from library`, 'removeRoot', root.id)}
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

function renderTagItem([tag, count]) {
    return renderQueryItem(tag, `t:${quoteQueryValue(tag)}`, count);
}

export default class ArtSidebar extends ReactiveComponent {
    connectedCallback() {
        this.bind();
    }

    bind() {
        this.handleEvents('click', {
            query: event => this.emitAction(event, 'cm-art-query', {
                query: event.target.closest('[data-query]').dataset.query
            }),
            addRoot: () => this.emit('cm-art-add-root'),
            openRoot: event => this.emitAction(event, 'cm-art-open-root'),
            editPolicy: event => this.emitAction(event, 'cm-art-edit-policy'),
            removeRoot: event => this.emitAction(event, 'cm-art-remove-root')
        });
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
            renderSection(L`Tags`, library.tagCounts.map(renderTagItem), L`No tags yet.`)
        ].join('');
    }

    renderFolders(library) {
        const addButton = renderIconButton('plus-lg', L`Add folder`, 'addRoot', '');
        const items = library.roots.map(root => renderRoot(library, root));
        return renderSection(L`Folders`, items, L`No folders yet.`, addButton);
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
