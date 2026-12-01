import ReactiveComponent from '../ReactiveComponent.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';
import { filterExtensions } from '../../../domain/extensions/extensionMetadata.js';
import { buildExtensionTree, extensionNodeKey }
    from '../../../domain/extensions/extensionTree.js';
import { extensionTypeLabels } from './extensionTypes.js';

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
        this.on('sl-selection-change', event => {
            this.selectItem(event.detail.selection[0]);
        });
        this.on('sl-expand', event => {
            this.expanded.add(event.target.dataset.nodeKey);
        });
        this.on('sl-collapse', event => {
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

    renderInstalledBadge(row) {
        if (!row.installed) return '';
        const installedVersion = String(row.installed.version ?? '');
        return (
            `<sl-badge variant="neutral" pill>
                ${L`${escapeHTML(installedVersion)} installed`}
            </sl-badge>`
        );
    }

    renderLeaf(node) {
        const { row } = node;
        const title = extensionTitle(row, node.segment);
        const selected = node.key === this.selectedKey ? 'selected' : '';
        return (
            `<sl-tree-item ${selected} data-node-key="${esc(node.key)}"
                data-extension-id="${esc(row.id)}" title="${esc(row.id)}">
                <span>${escapeHTML(title)}</span>
                ${this.renderInstalledBadge(row)}
            </sl-tree-item>`
        );
    }

    renderBranch(node, label) {
        const expanded = this.isExpanded(node) ? 'expanded' : '';
        const children = node.sortedChildren.map(child => this.renderNode(child));
        return (
            `<sl-tree-item ${expanded} data-node-key="${esc(node.key)}">
                <span>${escapeHTML(label)}</span>
                <small class="text-muted">${node.count}</small>
                ${children.join('')}
            </sl-tree-item>`
        );
    }

    renderNode(node, label = node.segment) {
        if (node.hasChildren) return this.renderBranch(node, label);
        return this.renderLeaf(node);
    }

    renderTree(rows) {
        const roots = buildExtensionTree(rows);
        const items = [];
        for (const [type, label] of extensionTypeLabels()) {
            if (!roots.has(type)) continue;
            items.push(this.renderBranch(roots.get(type), label));
        }
        return `<sl-tree selection="leaf">${items.join('')}</sl-tree>`;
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
        this.resultsContainer.innerHTML = rows.length
            ? this.renderTree(rows)
            : this.renderEmptyPrompt();
        this.emit('extension-results-changed', {
            count: rows.length, total: this.sourceRows.length
        });
    }

    render() {
        this.innerHTML = '<div class="results"></div>';
    }

    selectItem(item) {
        const id = item?.dataset.extensionId;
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
