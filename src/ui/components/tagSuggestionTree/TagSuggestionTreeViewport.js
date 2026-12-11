import {
    createSuggestionRow,
    updateSuggestionRow
} from './tagSuggestionRowElement.js';

const ROW_HEIGHT = 32;
const OVERSCAN = 6;

export default class TagSuggestionTreeViewport {
    #rows = [];
    #indices = new Map();
    #elements = new Map();
    #focusedId = null;
    #frame;

    constructor(region, tree, state, onSelectionChange) {
        Object.assign(this, { region, tree, state, onSelectionChange });
        this.observer = new ResizeObserver(() => this.scheduleRender());
        this.observer.observe(region);
        this.onScroll = () => this.scheduleRender();
        region.addEventListener('scroll', this.onScroll);
        this.onClick = event => this.click(event);
        tree.addEventListener('click', this.onClick);
        this.onKey = event => this.keydown(event);
        tree.addEventListener('keydown', this.onKey);
    }

    disconnect() {
        this.observer.disconnect();
        cancelAnimationFrame(this.#frame);
        this.region.removeEventListener('scroll', this.onScroll);
        this.tree.removeEventListener('click', this.onClick);
        this.tree.removeEventListener('keydown', this.onKey);
    }

    scheduleRender() {
        if (this.#frame !== undefined) return;
        this.#frame = requestAnimationFrame(() => {
            this.#frame = undefined;
            this.render();
        });
    }

    reset() {
        this.clearElements();
        this.#focusedId = null;
        this.region.scrollTop = 0;
        this.refresh();
    }

    clearElements() {
        for (const element of this.#elements.values()) element.remove();
        this.#elements.clear();
    }

    refresh() {
        this.#rows = this.state.visibleRows();
        this.#indices = new Map();
        this.#rows.forEach((row, index) => this.#indices.set(row.id, index));
        if (!this.#indices.has(this.#focusedId))
            this.#focusedId = this.#rows[0]?.id ?? null;
        this.tree.style.height = `${this.#rows.length * ROW_HEIGHT}px`;
        this.render();
    }

    render() {
        const top = this.region.scrollTop;
        const start = Math.max(0, Math.floor(top / ROW_HEIGHT) - OVERSCAN);
        const height = this.region.clientHeight || ROW_HEIGHT * 12;
        const last = Math.ceil((top + height) / ROW_HEIGHT);
        const end = Math.min(this.#rows.length, last + OVERSCAN);
        this.mountRows(start, end);
        this.syncActiveDescendant();
    }

    syncActiveDescendant() {
        if (this.#focusedId && this.#elements.has(this.#focusedId)) {
            this.tree.setAttribute('aria-activedescendant', this.#focusedId);
            return;
        }
        this.tree.removeAttribute('aria-activedescendant');
    }

    mountRows(start, end) {
        for (const [id, element] of this.#elements) {
            const index = this.#indices.get(id);
            if (index >= start && index < end) continue;
            element.remove();
            this.#elements.delete(id);
        }
        let next = null;
        for (let index = end - 1; index >= start; index--) {
            const row = this.#rows[index];
            const element = this.#elements.get(row.id) ?? createSuggestionRow(row);
            this.#elements.set(row.id, element);
            const needsPlacement = element.parentElement !== this.tree
                || element.nextElementSibling !== next;
            if (needsPlacement) this.tree.insertBefore(element, next);
            next = element;
            element.style.top = `${index * ROW_HEIGHT}px`;
            updateSuggestionRow(element, row, this.state);
            element.classList.toggle('focused', row.id === this.#focusedId);
        }
    }

    focus(index) {
        const row = this.#rows[index];
        if (!row) return;
        this.#focusedId = row.id;
        const top = index * ROW_HEIGHT;
        const bottom = top + ROW_HEIGHT;
        if (top < this.region.scrollTop) this.region.scrollTop = top;
        if (this.region.clientHeight
            && bottom > this.region.scrollTop + this.region.clientHeight)
            this.region.scrollTop = bottom - this.region.clientHeight;
        this.render();
    }

    toggleRowSelection(row) {
        const changed = row.kind === 'group'
            ? this.state.toggleGroup(row.groupIndex)
            : this.state.toggleCard(row.groupIndex, row.cardIndex);
        if (!changed) return;
        this.render();
        this.onSelectionChange();
    }

    toggleGroupExpansion(groupIndex) {
        this.state.toggleExpanded(groupIndex);
        this.refresh();
    }

    click(event) {
        const element = event.target.closest('.suggestion-row');
        const index = this.#indices.get(element?.id);
        const row = this.#rows[index];
        if (!row) return;
        this.#focusedId = row.id;
        this.tree.focus({ preventScroll: true });
        if (row.kind === 'group' && event.target.closest('.suggestion-disclosure')) {
            this.toggleGroupExpansion(row.groupIndex);
            return;
        }
        this.toggleRowSelection(row);
    }

    keydown(event) {
        const index = this.#indices.get(this.#focusedId);
        const row = this.#rows[index];
        if (!row) return;
        const actions = {
            ArrowUp: () => this.focus(Math.max(0, index - 1)),
            ArrowDown: () => this.focus(Math.min(index + 1, this.#rows.length - 1)),
            Home: () => this.focus(0),
            End: () => this.focus(this.#rows.length - 1),
            ArrowRight: () => this.focusChild(row, index),
            ArrowLeft: () => this.focusParent(row),
            Enter: () => this.toggleRowSelection(row),
            ' ': () => this.toggleRowSelection(row)
        };
        if (!Object.hasOwn(actions, event.key)) return;
        event.preventDefault();
        actions[event.key]();
    }

    focusChild(row, index) {
        if (row.kind !== 'group') return;
        if (!this.state.isExpanded(row.groupIndex)) {
            this.toggleGroupExpansion(row.groupIndex);
            return;
        }
        this.focus(index + 1);
    }

    focusParent(row) {
        if (row.kind === 'group' && this.state.isExpanded(row.groupIndex)) {
            this.toggleGroupExpansion(row.groupIndex);
            return;
        }
        if (row.kind === 'card')
            this.focus(this.#indices.get(`suggestion-group-${row.groupIndex}`));
    }
}
