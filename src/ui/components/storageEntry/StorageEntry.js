import ReactiveComponent from '../ReactiveComponent.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';
import { formatByteSize } from '../../../shared/formatByteSize.js';

const L = localize('storage-entry');

function describeFileCount(fileCount) {
    return fileCount === 1 ? L`1 file` : L`${fileCount} files`;
}

function describeUsage({ size, fileCount }) {
    if (!fileCount) return L`Empty`;
    return `${formatByteSize(size)} · ${describeFileCount(fileCount)}`;
}

export default class StorageEntry extends ReactiveComponent {
    location = null;

    connectedCallback() {
        this.render();
        this.bind();
        void this.measure();
    }

    get usageElement() {
        return this.querySelector('.usage');
    }

    get actionButton() {
        return this.querySelector('ltc-button');
    }

    set busy(value) {
        this.actionButton.loading = value;
    }

    bind() {
        this.handleEvents('click', {
            performAction: () => this.emit('storage-action')
        });
    }

    async measure() {
        this.usageElement.textContent = L`Measuring…`;
        try {
            this.usageElement.textContent = describeUsage(await this.location.measure());
        } catch (error) {
            log('user').error(`Could not measure ${this.location.id} storage`, error);
            this.usageElement.textContent = L`Size unavailable`;
        }
    }

    renderAction() {
        const { action } = this.location;
        if (!action) return '';
        return (
            `<ltc-button size="small" variant="outline" color="${esc(action.variant)}"
                data-click-action="performAction">
                ${escapeHTML(action.label)}
            </ltc-button>`
        );
    }

    render() {
        this.innerHTML = (
            `<header>
                <strong>${escapeHTML(this.location.label)}</strong>
                <small class="usage text-muted">${escapeHTML(L`Measuring…`)}</small>
            </header>
            <p class="text-muted">${escapeHTML(this.location.description)}</p>
            ${this.renderAction()}`
        );
    }
}

customElements.define('cm-storage-entry', StorageEntry);
