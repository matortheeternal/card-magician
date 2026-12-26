import ReactiveComponent from '../ReactiveComponent.js';
import { escapeHTML } from '../../../shared/htmlUtils.js';
import { filterExtensions } from '../../../domain/extensions/extensionMetadata.js';
import { buildExtensionTree, extensionNodeKey }
    from '../../../domain/extensions/extensionTree.js';
import { extensionTypeLabels } from './extensionTypes.js';
import { extensionBadges } from './extensionBadges.js';

const L = localize('extensions');

function extensionTitle(row, segment) {
    return String(row.metadata?.label || row.metadata?.name || segment);
}

export default class ExtensionResults extends ReactiveComponent {
    rows = [];
    filters = {};
    selected = null;
    catalogUnavailable = false;
    expanded = new Set(extensionTypeLabels().keys());

    connectedCallback() {
        this.render();
        this.bind();
        this.renderResults();
    }

    bind() {
        this.on('ltc-selection-change', event => {
            this.selectItem(event.detail.selection[0]);
        });
        this.on('ltc-expand', event => {
            this.expanded.add(event.target.dataset.nodeKey);
        });
        this.on('ltc-collapse', event => {
            this.expanded.delete(event.target.dataset.nodeKey);
        });
    }

    get resultsContainer() {
        return this.querySelector('.results');
    }

    get emptyMessage() {
        return this.querySelector('.no-content-prompt');
    }

    get visibleRows() {
        return filterExtensions(this.rows, this.filters);
    }

    get sourceRows() {
        return filterExtensions(this.rows, { source: this.filters.source });
    }

    get emptyText() {
        if (this.catalogUnavailable && this.filters.source === 'remote') {
            return L`The extension registry could not be reached. `
                + L`Check your connection, then refresh.`;
        }
        return L`No matching extensions.`;
    }

    get selectedKey() {
        return extensionNodeKey(this.selected);
    }

    show(rows, filters = this.filters) {
        this.rows = rows;
        this.filter(filters);
    }

    filter(filters) {
        this.filters = filters;
        if (this.isConnected) this.renderResults();
    }

    setSelection(row) {
        if (this.selected === row) return;
        this.selected = row;
        this.emit('extension-selection-changed', { extension: row });
    }

    reconcileSelection(rows) {
        const current = rows.find(row => row.id === this.selected?.id);
        this.setSelection(current ?? rows[0] ?? null);
    }

    isExpanded(node) {
        return !!this.filters.query || this.expanded.has(node.key)
            || node.contains(this.selectedKey);
    }

    renderBadges(row) {
        const badges = [];
        for (const { variant, label } of extensionBadges(row))
            badges.push(`<ltc-badge color="${variant}">${label()}</ltc-badge>`);
        return badges.join('');
    }

    createLeaf(node) {
        const { row } = node;
        const item = document.createElement('ltc-tree-item');
        item.selected = node.key === this.selectedKey;
        item.value = row.id;
        item.dataset.nodeKey = node.key;
        item.dataset.extensionId = row.id;
        item.title = row.id;
        const title = extensionTitle(row, node.segment);
        item.innerHTML = `<span>${escapeHTML(title)}</span>${this.renderBadges(row)}`;
        return item;
    }

    appendBranch(parent, node, label) {
        const item = document.createElement('ltc-tree-item');
        item.expanded = this.isExpanded(node);
        item.dataset.nodeKey = node.key;
        item.innerHTML = `<span>${escapeHTML(label)}</span>`
            + `<small class="text-muted">${node.count}</small>`;
        parent.append(item);
        for (const child of node.sortedChildren) this.appendNode(item, child);
    }

    appendNode(parent, node, label = node.segment) {
        if (node.hasChildren) return this.appendBranch(parent, node, label);
        parent.append(this.createLeaf(node));
    }

    renderTree(rows) {
        const tree = document.createElement('ltc-tree');
        tree.selectionMode = 'leaf';
        this.resultsContainer.replaceChildren(tree);
        const roots = buildExtensionTree(rows);
        for (const [type, label] of extensionTypeLabels()) {
            if (!roots.has(type)) continue;
            this.appendBranch(tree, roots.get(type), label);
        }
    }

    renderEmptyPrompt() {
        return (
            `<div class="no-content-prompt">
                <h2>${escapeHTML(this.emptyText)}</h2>
            </div>`
        );
    }

    renderResults() {
        const rows = this.visibleRows;
        this.reconcileSelection(rows);
        if (rows.length) this.renderTree(rows);
        if (!rows.length) this.resultsContainer.innerHTML = this.renderEmptyPrompt();
        this.emit('extension-results-changed', {
            count: rows.length, total: this.sourceRows.length
        });
    }

    render() {
        this.innerHTML = '<div class="results"></div>';
    }

    selectItem(idOrItem) {
        const id = typeof idOrItem === 'string'
            ? idOrItem
            : idOrItem?.dataset?.extensionId;
        const row = this.visibleRows.find(entry => entry.id === id);
        if (!row) return;
        this.setSelection(row);
        this.emit('extension-opened', { extension: row });
    }

    selectExtension(id) {
        const row = this.visibleRows.find(entry => entry.id === id);
        if (!row || row === this.selected) return;
        this.setSelection(row);
        this.renderResults();
    }
}

customElements.define('cm-extension-results', ExtensionResults);
