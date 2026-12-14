import ReactiveComponent from '../ReactiveComponent.js';
import ListViewViewport from './ListViewViewport.js';
import { getColumnSelectMode } from './columnSortService.js';
import { getActiveRow, selectRow, updateRowSelection } from './rowSelectionService.js';
import { emit, escapeHTML } from '../../../shared/htmlUtils.js';
import { resolveColumnId } from './columnId.js';

const L = localize('list-view');

function makeDefaultDisplayFunction(column) {
    const format = column.format ?? String;
    return (row) => escapeHTML(format(row.data[column.id]));
}

export default class ListView extends ReactiveComponent {
    #columns = [];
    #rows = [];
    #viewport = new ListViewViewport(this, (event, row) => this.onRowClick(event, row));
    activeRows = [];
    activeColumns = [];

    connectedCallback() {
        this.handleEvents('click', { addRowClick: this.addRowClick });
        this.on('scroll', () => this.#viewport.render());
        this.on('contextmenu', event => this.onContextMenu(event));
        if (this.#rows && this.#columns) this.render();
    }

    disconnectedCallback() {
        this.#viewport.disconnect();
        super.disconnectedCallback();
    }

    get rows() {
        return this.#rows;
    }

    set rows(newValue) {
        const previousActive = this.activeRow?.original;
        this.#rows = newValue;
        this.computeRows();
        this.refreshRows();
        if (previousActive !== this.activeRow?.original)
            emit(this, 'row-selected', { row: this.activeRow || null });
    }

    get activeRowElement() { return this.tbody.querySelector('tr.last-selected'); }

    get activeRow() {
        return getActiveRow(this.activeRows);
    }

    get columns() {
        return this.#columns;
    }

    set columns(newValue) {
        this.#columns = newValue;
        this.computeColumns();
        this.computeRows();
        if (this.#rows && this.#columns) this.render();
    }

    get selection() {
        return this.activeRows.filter(r => r.selected);
    }

    set selection(indexesToSelect) {
        const maxIndex = Math.max.apply(null, indexesToSelect);
        for (let i = 0; i < this.activeRows.length; i++) {
            this.activeRows[i].lastSelected = i === maxIndex;
            this.activeRows[i].selected = indexesToSelect.includes(i);
        }
        this.#viewport.updateSelection();
    }

    computeColumns() {
        const previousSorts = new Map(this.activeColumns.map(col => [col.id, col.sort]));
        this.activeColumns = this.columns.map(col => {
            const active = { ...col, id: resolveColumnId(col) };
            active.sort = previousSorts.get(active.id) ?? col.sort;
            if (!active.display) active.display = makeDefaultDisplayFunction(active);
            return active;
        });
    }

    computeRows() {
        const oldRowMap = new Map((this.activeRows || []).map(r => [r.original, r]));
        this.activeRows = this.rows.map(row => {
            const cols = this.activeColumns || [];
            const data = cols.reduce((obj, col) => {
                obj[col.id] = col.data(row);
                return obj;
            }, {});
            const oldRow = oldRowMap.get(row);
            return {
                data,
                tone: this.rowTone?.(row) ?? null,
                isSkeletonSlot: Boolean(row?.isSkeletonSlot),
                selected: oldRow?.selected || false,
                lastSelected: oldRow?.lastSelected || false,
                original: row
            };
        });
        const addedRow = this.activeRows.filter(row => !oldRowMap.has(row.original))
            .at(-1);
        this.sortRows();
        updateRowSelection(this.activeRows, oldRowMap, addedRow);
    }

    defaultCompare(col, a, b) {
        const aData = a.data[col.id];
        const bData = b.data[col.id];
        return aData.localeCompare(bData);
    }

    sortRows() {
        const sortCols = this.activeColumns
            .filter(col => Boolean(col.sort))
            .sort((a, b) => a.sort.priority - b.sort.priority);
        if (!sortCols.length) return;
        this.activeRows.sort((a, b) => {
            for (const col of sortCols) {
                const diff = col.compare
                    ? col.compare(a, b)
                    : this.defaultCompare(col, a, b);
                if (!diff) continue;
                return col.sort.direction === 'asc' ? -diff : diff;
            }
            return 0;
        });
    }

    get addRowLabel() {
        return this.getAttribute('add-row-label')
            || L`Click to add a row`;
    }

    get addRow() {
        return this.querySelector('.add-row');
    }

    get colGroup() {
        return this.querySelector('colgroup');
    }

    get thead() {
        return this.querySelector('thead');
    }

    get tbody() {
        return this.querySelector('tbody');
    }

    generateIconWithTooltip(container, content, iconName) {
        const tooltip = document.createElement('ltc-tooltip');
        tooltip.hoist = true;
        tooltip.placement = 'bottom';
        tooltip.content = content;

        const icon = document.createElement('ltc-icon');
        icon.name = iconName;
        tooltip.appendChild(icon);

        container.append(tooltip);
    }

    renderSort(th, sort) {
        const sortContainer = document.createElement('div');
        sortContainer.classList.add('column-sort');
        if (sort.priority) {
            this.generateIconWithTooltip(
                sortContainer,
                `Sort Priority ${sort.priority}`,
                `${sort.priority || '0'}-circle-fill`
            );
        }
        const isAscending = sort.direction === 'asc';
        const sortOrderLabel = isAscending ? 'ascending' : 'descending';
        this.generateIconWithTooltip(
            sortContainer,
            `Sorted in ${sortOrderLabel} order`,
            isAscending ? 'arrow-up' : 'arrow-down'
        );
        th.appendChild(sortContainer);
    }

    generateResizeHandle(index) {
        const resizeHandle = document.createElement('div');
        resizeHandle.classList.add('resize-handle');
        resizeHandle.addEventListener('mousedown', event => {
            this.onResizeMouseDown(event, index);
        });
        return resizeHandle;
    }

    generateHeaderCell(col, index) {
        const th = document.createElement('th');
        th.addEventListener('click', event => this.onHeaderClick(event, col));
        th.appendChild(document.createTextNode(col.label));
        th.title = col.title ?? '';
        if (col.sort) this.renderSort(th, col.sort);
        th.appendChild(this.generateResizeHandle(index));
        return th;
    }

    renderColumns() {
        this.colGroup.innerHTML = this.activeColumns
            .map(col => `<col style="width:${col.width || 'auto'}">`)
            .join('');
        const headerRow = document.createElement('tr');
        this.activeColumns.forEach((col, index) => {
            headerRow.appendChild(this.generateHeaderCell(col, index));
        });
        this.thead.replaceChildren(headerRow);
    }

    refreshRows() {
        if (!this.tbody) return this.render();
        const hasRows = this.activeRows.length > 0;
        const hasHeader = this.thead.rows.length > 0;
        if (hasRows !== hasHeader) return this.render();
        this.#viewport.refresh();
    }

    renderAddRowLabel() {
        this.addRow.textContent = this.addRowLabel;
    }

    render() {
        this.#viewport.disconnect();
        this.innerHTML = (
            `<table class="list-view-table">
                <colgroup></colgroup>
                <thead></thead>
                <tbody></tbody>
            </table>
            <div class="add-row" data-click-action="addRowClick"></div>`
        );
        if (this.activeRows.length) {
            this.renderColumns();
            this.renderAddRowLabel();
        }
        this.#viewport.refresh();
        if (this.isConnected) this.#viewport.connect();
    }

    onHeaderClick(event, column) {
        if (this.resizing) return;
        event.stopImmediatePropagation();
        const mode = getColumnSelectMode(column, event);
        mode.select(column, this.activeColumns);
        if (!column.sort) this.computeRows();
        this.sortRows();
        emit(this, 'sort-updated');
        this.renderColumns();
        this.#viewport.refresh();
    }

    onResizeMouseDown(event, colIndex) {
        event.stopImmediatePropagation();
        const listView = this;
        listView.resizing = true;
        document.body.classList.add('column-resizing');
        const column = this.colGroup.children[colIndex];
        const startX = event.clientX;
        const startWidth = event.target.parentNode.offsetWidth;

        function onMouseMove(moveEvent) {
            const delta = moveEvent.clientX - startX;
            const newWidth = Math.max(40, startWidth + delta);
            column.style.width = newWidth + 'px';
        }

        function onMouseUp(event) {
            event.stopImmediatePropagation();
            listView.resizing = false;
            document.body.classList.remove('column-resizing');
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
        }

        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
    }

    moveSelection(offset) {
        if (!this.activeRows.length) return;
        const activeIndex = this.activeRows.indexOf(this.activeRow);
        const targetIndex = activeIndex < 0 ? 0 : activeIndex + offset;
        const target = this.activeRows[targetIndex];
        if (!target || target === this.activeRow) return;
        this.revealRow(target.original);
    }

    revealRow(original) {
        const index = this.activeRows.findIndex(row => row.original === original);
        if (index < 0) return;
        this.selection = [index];
        emit(this, 'row-selected', { row: this.activeRow, userInitiated: true });
        const headerHeight = Math.ceil(this.thead.getBoundingClientRect().height);
        this.style.scrollPaddingBlockStart = `${headerHeight}px`;
        this.#viewport.reveal(index);
    }

    onRowClick(event, row) {
        this.applyRowSelection(row, event.ctrlKey, event.shiftKey);
    }

    applyRowSelection(row, multiSelect, rangeSelect) {
        selectRow(this.activeRows, row, multiSelect, rangeSelect);
        this.#viewport.updateSelection();
        emit(this, 'row-selected', { row, userInitiated: true });
    }

    findEventRow(event) {
        const element = event.target.closest('tbody tr[data-row-index]');
        return element ? this.activeRows[Number(element.dataset.rowIndex)] : null;
    }

    onContextMenu(event) {
        const row = this.findEventRow(event);
        if (!row) return;
        event.preventDefault();
        if (!row.selected) this.applyRowSelection(row, false, false);
        emit(this, 'row-context-menu', { row, x: event.clientX, y: event.clientY });
    }

    addRowClick() {
        emit(this, 'add-row-click');
    }
}

customElements.define('cm-list-view', ListView);
