import problemTreeRows from './problemTreeRows.js';
import { createProblemRow, updateProblemRow } from './problemTreeRowElement.js';

const ROW_HEIGHT = 24;
const OVERSCAN = 6;

export default class ProblemsTreeViewport {
    #roots = [];
    #rows = [];
    #indices = new Map();
    #elements = new Map();
    #expansion = new Map();
    #expandedByDefault = true;
    #focused;
    #selected;
    #frame;

    constructor(region, tree, activate) {
        Object.assign(this, { region, tree, activate });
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

    expanded(node) {
        return this.#expansion.get(node) ?? this.#expandedByDefault;
    }

    reset(roots) {
        this.#rows = [];
        this.#focused = undefined;
        this.#selected = undefined;
        this.#expansion.clear();
        this.#expandedByDefault = true;
        this.region.scrollTop = 0;
        this.refresh(roots);
    }

    refresh(roots = this.#roots) {
        const top = this.region.scrollTop;
        const anchor = this.#rows[Math.floor(top / ROW_HEIGHT)]?.node;
        this.#roots = roots;
        this.#rows = problemTreeRows(roots, node => this.expanded(node));
        this.#indices = new Map();
        this.#rows.forEach(({ node }, index) => this.#indices.set(node.id, index));
        this.#focused = this.visibleAncestor(this.#focused) ?? this.#rows[0]?.node;
        this.tree.style.height = `${this.#rows.length * ROW_HEIGHT}px`;
        const visible = this.visibleAncestor(anchor);
        if (visible) {
            const offset = visible === anchor ? top % ROW_HEIGHT : 0;
            this.region.scrollTop = this.#indices.get(visible.id) * ROW_HEIGHT + offset;
        }
        this.render();
    }

    visibleAncestor(node) {
        for (let current = node; current; current = current.parent)
            if (this.#indices.has(current.id)) return current;
    }

    setExpanded(expanded) {
        this.#expandedByDefault = expanded;
        this.#expansion.clear();
        this.refresh();
    }

    toggle(node) {
        if (!node.children.size) return;
        this.#expansion.set(node, !this.expanded(node));
        this.refresh();
    }

    render() {
        const top = this.region.scrollTop;
        const start = Math.max(0, Math.floor(top / ROW_HEIGHT) - OVERSCAN);
        const bottom = top + this.region.clientHeight;
        const last = Math.ceil(bottom / ROW_HEIGHT);
        const end = Math.min(this.#rows.length, last + OVERSCAN);
        this.mountRows(start, end);
        if (this.#elements.has(this.#focused?.id))
            this.tree.setAttribute('aria-activedescendant', this.#focused.id);
        if (!this.#elements.has(this.#focused?.id))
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
            const { node } = row;
            const element = this.#elements.get(node.id) ?? createProblemRow(node);
            this.#elements.set(node.id, element);
            const needsPlacement = element.parentElement !== this.tree
                || element.nextElementSibling !== next;
            if (needsPlacement)
                this.tree.insertBefore(element, next);
            next = element;
            element.style.top = `${index * ROW_HEIGHT}px`;
            updateProblemRow(element, row, this.expanded(node));
            element.classList.toggle('focused', node === this.#focused);
            element.setAttribute('aria-selected', String(node === this.#selected));
        }
    }

    focus(index) {
        const row = this.#rows[index];
        if (!row) return;
        this.#focused = row.node;
        const top = index * ROW_HEIGHT;
        const bottom = top + ROW_HEIGHT;
        if (top < this.region.scrollTop) this.region.scrollTop = top;
        if (bottom > this.region.scrollTop + this.region.clientHeight)
            this.region.scrollTop = bottom - this.region.clientHeight;
        this.render();
    }

    activateNode(node, element) {
        this.#selected = node;
        this.render();
        this.activate(node, element);
    }

    click(event) {
        const element = event.target.closest('.problem-row');
        const index = this.#indices.get(element?.id);
        const node = this.#rows[index]?.node;
        if (!node) return;
        this.#focused = node;
        this.tree.focus({ preventScroll: true });
        const disclosure = event.target.closest('.problem-disclosure');
        if (disclosure || !node.value) return this.toggle(node);
        this.activateNode(node, element);
    }

    keydown(event) {
        const node = this.#focused;
        if (!node) return;
        const index = this.#indices.get(node.id);
        const actions = {
            ArrowUp: () => this.focus(Math.max(0, index - 1)),
            ArrowDown: () => this.focus(Math.min(index + 1, this.#rows.length - 1)),
            Home: () => this.focus(0),
            End: () => this.focus(this.#rows.length - 1),
            ArrowRight: () => this.focusChild(node, index),
            ArrowLeft: () => this.focusParent(node),
            Enter: () => this.activateFocused(node, index),
            ' ': () => this.activateFocused(node, index)
        };
        if (!Object.hasOwn(actions, event.key)) return;
        event.preventDefault();
        actions[event.key]();
    }

    focusChild(node, index) {
        if (!node.children.size) return;
        if (!this.expanded(node)) return this.toggle(node);
        this.focus(index + 1);
    }

    focusParent(node) {
        if (node.children.size && this.expanded(node)) return this.toggle(node);
        if (node.parent) this.focus(this.#indices.get(node.parent.id));
    }

    activateFocused(node, index) {
        if (!node.value) return this.toggle(node);
        this.focus(index);
        this.activateNode(node, this.#elements.get(node.id));
    }
}
