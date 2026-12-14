const OVERSCAN = 8;
const INITIAL_ROW_HEIGHT = 24;

function makeSpacer(columnCount, height) {
    const row = document.createElement('tr');
    row.className = 'list-view-spacer';
    row.setAttribute('aria-hidden', 'true');
    const cell = row.insertCell();
    cell.colSpan = columnCount;
    cell.style.height = `${height}px`;
    return row;
}

export default class ListViewViewport {
    #rowHeight = INITIAL_ROW_HEIGHT;
    #headerHeight = 0;
    #start = 0;
    #elements = [];
    #resizeFrame = null;

    constructor(list, onRowClick) {
        this.list = list;
        this.onRowClick = onRowClick;
        this.observer = new ResizeObserver(() => this.scheduleResize());
    }

    connect() {
        this.observer.observe(this.list);
        this.observer.observe(this.list.tbody);
    }

    disconnect() {
        this.observer.disconnect();
        if (this.#resizeFrame !== null) cancelAnimationFrame(this.#resizeFrame);
        this.#resizeFrame = null;
    }

    scheduleResize() {
        if (this.#resizeFrame !== null) return;
        this.#resizeFrame = requestAnimationFrame(() => {
            this.#resizeFrame = null;
            this.resize();
        });
    }

    get visibleHeight() {
        return Math.max(this.#rowHeight, this.list.clientHeight - this.#headerHeight);
    }

    get bounds() {
        const count = this.list.activeRows.length;
        const first = Math.min(count, Math.floor(this.list.scrollTop / this.#rowHeight));
        const start = Math.max(0, first - OVERSCAN);
        const lowerEdge = this.list.scrollTop + this.visibleHeight;
        const last = Math.ceil(lowerEdge / this.#rowHeight);
        const end = Math.min(count, last + OVERSCAN);
        return { start, end };
    }

    resize() {
        const row = this.#elements[0];
        const rowHeight = row ? parseFloat(getComputedStyle(row).height) : 0;
        const heightChanged = Boolean(rowHeight && rowHeight !== this.#rowHeight);
        if (rowHeight) this.#rowHeight = rowHeight;
        this.#headerHeight = this.list.thead.getBoundingClientRect().height;
        this.render(heightChanged);
    }

    refresh() {
        this.list.tbody.parentElement.setAttribute(
            'aria-rowcount', this.list.activeRows.length + this.list.thead.rows.length
        );
        this.#elements = [];
        this.render(true);
        this.resize();
    }

    makeRow(model, index) {
        const row = document.createElement('tr');
        row.dataset.rowIndex = index;
        row.setAttribute('aria-rowindex', index + 2);
        if (model.tone) row.dataset.tone = model.tone;
        if (model.isSkeletonSlot) row.classList.add('skeleton-slot');
        row.addEventListener('click', event => this.onRowClick(event, model));
        for (const column of this.list.activeColumns) {
            const content = document.createElement('div');
            content.className = 'list-view-cell-content';
            content.innerHTML = column.display(model);
            row.insertCell().appendChild(content);
        }
        return row;
    }

    render(force = false) {
        const { start, end } = this.bounds;
        if (!force && start === this.#start && end === start + this.#elements.length)
            return;
        this.#start = start;
        this.#elements = this.list.activeRows.slice(start, end).map((model, offset) => {
            return this.makeRow(model, start + offset);
        });
        const columns = this.list.activeColumns.length;
        const children = [...this.#elements];
        if (start) children.unshift(makeSpacer(columns, start * this.#rowHeight));
        const remaining = this.list.activeRows.length - end;
        if (remaining) children.push(makeSpacer(columns, remaining * this.#rowHeight));
        this.list.tbody.replaceChildren(...children);
        this.updateSelection();
    }

    updateSelection() {
        for (let offset = 0; offset < this.#elements.length; offset++) {
            const element = this.#elements[offset];
            const model = this.list.activeRows[this.#start + offset];
            element.classList.toggle('selected', model.selected);
            element.classList.toggle('last-selected', model.lastSelected);
        }
    }

    reveal(index) {
        const top = index * this.#rowHeight;
        const bottom = top + this.#rowHeight;
        if (!this.#elements[index - this.#start]) {
            this.list.scrollTop = top < this.list.scrollTop
                ? top : bottom - this.visibleHeight;
            this.render();
        }
        this.#elements[index - this.#start]?.scrollIntoView({ block: 'nearest' });
        this.render();
    }
}
