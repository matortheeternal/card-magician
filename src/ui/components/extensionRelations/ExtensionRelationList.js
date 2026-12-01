import ReactiveComponent from '../ReactiveComponent.js';
import { escapeHTML } from '../../../shared/htmlUtils.js';
import { renderExtensionLink } from './renderExtensionLink.js';

const L = localize('extensions');

export default class ExtensionRelationList extends ReactiveComponent {
    #items = [];

    get items() {
        return this.#items;
    }

    set items(items) {
        this.#items = items;
        if (this.isConnected) this.render();
    }

    get emptyText() {
        throw new Error('Not implemented.');
    }

    renderStatus() {
        return '';
    }

    connectedCallback() {
        this.handleEvents('click', {
            reveal: event => this.reveal(event)
        });
        this.render();
    }

    reveal(event) {
        const { extensionId } = event.target.closest('[data-extension-id]').dataset;
        this.emit('extension-reveal', { id: extensionId });
    }

    renderItem(item) {
        return (
            `<tr>
                <td>${renderExtensionLink(item.id, item.row)}</td>
                <td><code>${escapeHTML(item.range)}</code></td>
                <td>${this.renderStatus(item)}</td>
            </tr>`
        );
    }

    render() {
        if (!this.#items.length) {
            this.innerHTML = `<p class="text-muted">${this.emptyText}</p>`;
            return;
        }
        this.innerHTML = (
            `<table>
                <thead><tr>
                    <th>${L`Extension`}</th><th>${L`Version range`}</th><th></th>
                </tr></thead>
                <tbody>${this.#items.map(item => this.renderItem(item)).join('')}</tbody>
            </table>`
        );
    }
}
