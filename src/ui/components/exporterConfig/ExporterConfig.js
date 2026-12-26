import ReactiveComponent from '../ReactiveComponent.js';
import { getExporter, loadExporter } from '../../../domain/export/exporterManager.js';
import { emit, esc, escapeHTML } from '../../../shared/htmlUtils.js';
import { initializeFields } from '../../systems/fieldSystem.js';

const L = localize('exporter-config');

export default class ExporterConfig extends ReactiveComponent {
    connectedCallback() {
        this.setAttribute('data-form-provider', '');
        this.render();
        this.bind();
    }

    bind() {
        this.handleEvents('click', {
            onRemoveClick: () => this.onRemoveClick()
        });
    }

    get exporterId() {
        return this._exporterId ??= this.getAttribute('exporter-id');
    }

    get exporter() {
        return this._exporter ??= getExporter(this.exporterId);
    }

    get model() {
        return this._model ??= initializeFields(
            this.fields,
            activeProject.export[this.exporterId]
        );
    }

    get fields() {
        return this._fields ??= this.exporter.ExporterClass.options;
    }

    async render() {
        await loadExporter(this.exporter);
        this.innerHTML = (
            `<header>
                <strong>${escapeHTML(this.exporter.label || this.exporterId)}</strong>
                <br>
                <small class="text-muted">
                    ${escapeHTML(this.exporter.description || '')}
                </small>
            </header>
            <ltc-tooltip content="${esc(L`Remove exporter`)}">
                <ltc-button
                    variant="icon"
                    class="remove-btn"
                    aria-label="${esc(L`Remove exporter`)}"
                    data-click-action="onRemoveClick">
                    <ltc-icon name="x-lg"></ltc-icon>
                </ltc-button>
            </ltc-tooltip>
            <div class="form">${this.exporter.form}</div>`
        );
    }

    onRemoveClick() {
        emit(this, 'remove-exporter', { id: this.exporterId });
    }
}

customElements.define('cm-exporter-config', ExporterConfig);
