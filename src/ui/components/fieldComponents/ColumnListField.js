import FieldComponent from './FieldComponent.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';
import { moveColumn, setColumnVisibility } from './columnListEdits.js';

const L = localize('column-list-field');

function flag(name, enabled) {
    return enabled ? name : '';
}

export default class ColumnListField extends FieldComponent {
    static tagName = 'cm-column-list-field';
    eventKey = 'change';
    #draggedId = null;
    #dropTarget = null;

    static matches(field) {
        return field.type === 'columnlist';
    }

    get list() {
        return this.querySelector('ol');
    }

    get visibleCount() {
        return this.value.filter(column => column.visible).length;
    }

    bind() {
        super.bind();
        this.handleEvents('click', {
            moveUp: event => this.moveBy(event, -1),
            moveDown: event => this.moveBy(event, 1)
        });
        this.on('dragstart', event => this.startDrag(event));
        this.on('dragover', event => this.dragOver(event));
        this.on('drop', event => this.drop(event));
        this.on('dragend', () => this.endDrag());
    }

    render() {
        this.innerHTML = `
            <strong>${escapeHTML(this.field.label)}</strong>
            <small>${escapeHTML(this.field.description ?? '')}</small>
            <ol></ol>
        `;
        this.loadValue();
    }

    loadValue() {
        if (!this.list) return;
        this.list.innerHTML = this.value
            .map((column, index) => this.renderItem(column, index)).join('');
    }

    renderItem(column, index) {
        const label = escapeHTML(column.label);
        const isLastVisible = column.visible && this.visibleCount === 1;
        return `
            <li draggable="true" data-column-id="${esc(column.id)}">
                <ltc-icon name="grip-vertical"></ltc-icon>
                <ltc-checkbox size="small" ${flag('checked', column.visible)}
                    ${flag('disabled', isLastVisible)}>${label}</ltc-checkbox>
                <ltc-button variant="icon" data-click-action="moveUp"
                    aria-label="${esc(L`Move ${column.label} up`)}"
                    ${flag('disabled', index === 0)}>
                    <ltc-icon name="arrow-up"></ltc-icon>
                </ltc-button>
                <ltc-button variant="icon" data-click-action="moveDown"
                    aria-label="${esc(L`Move ${column.label} down`)}"
                    ${flag('disabled', index === this.value.length - 1)}>
                    <ltc-icon name="arrow-down"></ltc-icon>
                </ltc-button>
            </li>
        `;
    }

    columnIdFrom(event) {
        return event.target.closest('[data-column-id]')?.dataset.columnId;
    }

    indexOf(id) {
        return this.value.findIndex(column => column.id === id);
    }

    async getChangedValue(event) {
        const id = this.columnIdFrom(event);
        return setColumnVisibility(this.value, id, event.target.checked);
    }

    moveBy(event, offset) {
        const id = this.columnIdFrom(event);
        const action = event.target.closest('[data-click-action]').dataset.clickAction;
        this.moveTo(id, this.indexOf(id) + offset);
        this.focusControl(id, action);
    }

    moveTo(id, targetIndex) {
        const columns = moveColumn(this.value, id, targetIndex);
        if (columns !== this.value) this.applyChange(columns);
    }

    focusControl(id, action) {
        const item = this.list.querySelector(`[data-column-id="${CSS.escape(id)}"]`);
        const button = item.querySelector(`[data-click-action="${action}"]`);
        const target = button.disabled ? item.querySelector('ltc-checkbox') : button;
        target.focus();
    }

    startDrag(event) {
        const id = this.columnIdFrom(event);
        if (!id) return;
        this.#draggedId = id;
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', id);
    }

    dragOver(event) {
        const item = event.target.closest('[data-column-id]');
        if (!this.#draggedId || !item) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        if (item === this.#dropTarget) return;
        this.#dropTarget?.removeAttribute('data-drag-over');
        this.#dropTarget = item;
        item.setAttribute('data-drag-over', '');
    }

    drop(event) {
        const targetId = this.columnIdFrom(event);
        if (!this.#draggedId || !targetId) return;
        event.preventDefault();
        const id = this.#draggedId;
        this.endDrag();
        this.moveTo(id, this.indexOf(targetId));
    }

    endDrag() {
        this.#dropTarget?.removeAttribute('data-drag-over');
        this.#dropTarget = null;
        this.#draggedId = null;
    }
}

registerField(ColumnListField);
