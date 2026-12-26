import element from './element.js';

const L = localize('game-magic');

function groupPath({ category, group, subgroup }) {
    return [category, group, subgroup].filter(Boolean);
}

function searchText(inspection) {
    return [inspection.title, ...groupPath(inspection), inspection.id]
        .join(' ').toLowerCase();
}

function stopClick(event) {
    event.stopPropagation();
}

function treeItem(title) {
    const item = element('ltc-tree-item');
    const label = element('span', title);
    label.title = title;
    const checkbox = element('ltc-checkbox');
    checkbox.size = 'small';
    checkbox.setAttribute('aria-label', L`Enable ${title}`);
    checkbox.addEventListener('click', stopClick);
    item.append(label, checkbox);
    return item;
}

function ownCheckbox(item) {
    return item.querySelector(
        ':scope > [data-slot="body"] > ltc-checkbox, :scope > ltc-checkbox'
    );
}

function expandAncestors(item) {
    for (let parent = item.parentElement?.closest('ltc-tree-item'); parent;
        parent = parent.parentElement?.closest('ltc-tree-item'))
        parent.expanded = true;
}

export default class InspectionTree extends ReactiveComponent {
    inspections = [];
    disabledIds = new Set();
    selectedId = null;

    connectedCallback() {
        this.render();
        this.bind();
    }

    get filter() {
        return this.querySelector('ltc-input');
    }

    get tree() {
        return this.querySelector('ltc-tree');
    }

    get leafItems() {
        return this.tree.querySelectorAll('ltc-tree-item[data-inspection-id]');
    }

    get groupItems() {
        return this.tree.querySelectorAll('ltc-tree-item[data-group]');
    }

    bind() {
        this.filter.addEventListener('input', () => this.filterChanged());
        this.tree.addEventListener('ltc-selection-change', event => {
            event.stopPropagation();
            this.select(event.detail.selection[0]);
        });
        this.tree.addEventListener('change', event => {
            const checkbox = event.target.closest('ltc-checkbox');
            if (checkbox) this.toggle(checkbox);
        });
    }

    filterChanged() {
        this.renderTree();
        this.emit('inspection-select', { id: this.selectedId });
    }

    select(id) {
        if (!id) return;
        this.selectedId = id;
        this.emit('inspection-select', { id });
    }

    toggle(checkbox) {
        const ids = this.inspectionIdsIn(checkbox.closest('ltc-tree-item'));
        this.setEnabled(ids, checkbox.checked);
        this.emit('inspections-toggle', { ids, enabled: checkbox.checked });
    }

    setEnabled(ids, enabled) {
        const update = enabled ? 'delete' : 'add';
        for (const id of ids) this.disabledIds[update](id);
        this.syncCheckboxes();
    }

    inspectionIdsIn(item) {
        if (item.dataset.inspectionId) return [item.dataset.inspectionId];
        const leaves = item.querySelectorAll('ltc-tree-item[data-inspection-id]');
        return Array.from(leaves, leaf => leaf.dataset.inspectionId);
    }

    syncCheckboxes() {
        for (const leaf of this.leafItems)
            ownCheckbox(leaf).checked = !this.disabledIds.has(leaf.dataset.inspectionId);
        for (const group of this.groupItems) this.syncGroupCheckbox(group);
    }

    syncGroupCheckbox(group) {
        const ids = this.inspectionIdsIn(group);
        const enabledCount = ids.filter(id => !this.disabledIds.has(id)).length;
        const checkbox = ownCheckbox(group);
        checkbox.checked = enabledCount === ids.length;
        checkbox.indeterminate = enabledCount > 0 && enabledCount < ids.length;
    }

    render() {
        const search = element('search');
        const filter = element('ltc-input');
        filter.type = 'search';
        filter.size = 'small';
        filter.placeholder = L`Filter inspections`;
        filter.setAttribute('aria-label', L`Filter inspections`);
        search.append(filter);
        const tree = element('ltc-tree');
        tree.selectionMode = 'leaf';
        tree.setAttribute('aria-label', L`Inspections`);
        this.replaceChildren(search, tree);
        this.renderTree();
    }

    renderTree() {
        const term = this.filter.value.trim().toLowerCase();
        const inspections = this.inspections.filter(item =>
            searchText(item).includes(term));
        this.selectedId = inspections.find(item => item.id === this.selectedId)?.id
            ?? inspections[0]?.id ?? null;
        this.tree.replaceChildren();
        const groups = new Map();
        for (const inspection of inspections)
            this.appendLeaf(groups, inspection, term);
        this.tree.hidden = !inspections.length;
        this.syncCheckboxes();
    }

    appendLeaf(groups, inspection, term) {
        let parent = this.tree;
        for (const title of groupPath(inspection))
            parent = this.groupItem(groups, title, parent);
        const leaf = treeItem(inspection.title);
        leaf.value = inspection.id;
        leaf.dataset.inspectionId = inspection.id;
        leaf.selected = inspection.id === this.selectedId;
        parent.append(leaf);
        if (leaf.selected || term) expandAncestors(leaf);
    }

    groupItem(groups, title, parent) {
        const key = `${parent.dataset.group ?? ''}/${title}`;
        if (groups.has(key)) return groups.get(key);
        const group = treeItem(title);
        group.dataset.group = key;
        parent.append(group);
        groups.set(key, group);
        return group;
    }
}

customElements.define('cm-inspection-tree', InspectionTree);
