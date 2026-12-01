import ReactiveComponent from '../ReactiveComponent.js';
import { renderExtensionGroups } from './extensionGroups.js';
import { renderExtensionChangeRow } from './extensionChangeRow.js';

const L = localize('extension-change-list');

export default class ExtensionChangeList extends ReactiveComponent {
    #changes = [];

    connectedCallback() {
        this.render();
        this.bind();
    }

    get changes() {
        return this.#changes;
    }

    set changes(changes) {
        this.#changes = changes;
        this.render();
    }

    set hideUnavailable(hidden) {
        this.toggleAttribute('data-hide-unavailable', hidden);
    }

    get checkboxes() {
        return [...this.querySelectorAll('sl-checkbox[data-change-index]')];
    }

    rowAt(index) {
        return this.querySelector(`sl-checkbox[data-change-index="${index}"]`)
            .closest('article');
    }

    renderChange(index) {
        const change = this.#changes[index];
        this.rowAt(index).outerHTML = renderExtensionChangeRow(change, index);
    }

    get selected() {
        return this.checkboxes.filter(checkbox => checkbox.checked)
            .map(checkbox => this.#changes[checkbox.dataset.changeIndex])
            .filter(change => change.selectable);
    }

    bind() {
        this.on('sl-change', event => {
            if (!event.target.matches('sl-checkbox[data-change-index]')) return;
            this.emit('extension-changes-selected');
        });
    }

    renderEmptyState() {
        if (this.#changes.some(change => !change.isUnavailable)) return '';
        return `<p>${L`No extensions are available.`}</p>`;
    }

    render() {
        this.innerHTML = renderExtensionGroups(this.#changes) + this.renderEmptyState();
    }
}

customElements.define('cm-extension-change-list', ExtensionChangeList);
