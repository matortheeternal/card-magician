import { esc, escapeHTML } from '../../../shared/htmlUtils.js';
import ReactiveComponent from '../ReactiveComponent.js';

const L = localize('form-toggle');

export function removeButtonHTML(label) {
    return (
        `<ltc-tooltip content="${L`Remove ${esc(label)}`}">
            <ltc-button
                variant="icon"
                class="remove-btn"
                aria-label="${L`Remove ${esc(label)}`}"
                data-click-action="onRemoveClick">
                <ltc-icon name="x-lg"></ltc-icon>
            </ltc-button>
        </ltc-tooltip>`
    );
}

export function addButtonHTML(label) {
    return (
        `<ltc-button
            class="add-btn"
            data-click-action="onAddClick"
            size="small"
            color="success"
            variant="outline">
            <ltc-icon data-slot="prefix" name="plus-lg"></ltc-icon>
            ${L`Add ${escapeHTML(label)}`}
        </ltc-button>`
    );
}

export default class FormToggle extends ReactiveComponent {
    static create(target, label) {
        const toggle = document.createElement('form-toggle');
        toggle.setAttribute('label', label);
        toggle.target = target;
        return toggle;
    }

    connectedCallback() {
        this.render();
        this.bind();
    }

    get label() {
        return this._label ??= this.getAttribute('label');
    }

    bind() {
        this.handleEvents('click', {
            onAddClick: () => this.target.toggleShow(true),
            onRemoveClick: () => this.target.toggleShow(false)
        });
    }

    render() {
        this.innerHTML = this.target.show
            ? removeButtonHTML(this.label)
            : addButtonHTML(this.label);
    }
}

customElements.define('form-toggle', FormToggle);
