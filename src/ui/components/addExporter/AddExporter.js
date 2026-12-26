import ReactiveComponent from '../ReactiveComponent.js';
import {
    getExporter,
    getLoadedExporters,
    loadExporter,
} from '../../../domain/export/exporterManager.js';
import { emit, esc, escapeHTML } from '../../../shared/htmlUtils.js';
import { initializeFields } from '../../systems/fieldSystem.js';

const L = localize('add-exporter');
const report = createReporter({ unit: 'AddExporter', label: 'Exporter Config' });

export default class AddExporter extends ReactiveComponent {
    error = '';

    connectedCallback() {
        this.render();
        this.handleEvents('click', {
            addExporter: event => this.addExporter(event),
        });
        this.watch('export', activeProject, 'export', () => this.render());
    }

    get availableExporters() {
        return getLoadedExporters().filter(exporter => {
            return !Object.hasOwn(this.model, exporter.id);
        });
    }

    get model() {
        return this.closest('cm-configure-exporters')?.model;
    }

    async addExporter(event) {
        const menuItem = event.target.closest('ltc-menu-item');
        const exporterId = menuItem?.value;
        if (!exporterId || Object.hasOwn(this.model, exporterId)) return;

        const exporter = getExporter(exporterId);
        menuItem.disabled = true;
        try {
            await loadExporter(exporter);
            this.model[exporterId] = initializeFields(
                exporter.ExporterClass.options || [],
                {}
            );
            this.error = '';
            emit(this, 'exporter-added', { id: exporterId });
        } catch (error) {
            report('addExporter', error, [exporterId, exporter]);
            log('user').error(`Could not add exporter ${exporterId}`, error);
            this.error = L`Could not add ${exporter.label}.`;
        }
        this.render();
    }

    renderMenu() {
        return this.availableExporters.map(exporter => (
            `<ltc-menu-item
                value="${esc(exporter.id)}"
                data-click-action="addExporter">
                <div>
                    <span class="text-emphasis">
                        ${escapeHTML(exporter.label || exporter.id)}
                    </span><br>
                    <small class="text-muted">
                        ${escapeHTML(exporter.description || '')}
                    </small>
                </div>
            </ltc-menu-item>`
        )).join('');
    }

    render() {
        const disabled = this.availableExporters.length === 0;
        const title = disabled
            ? L`All available exporters have been added.`
            : '';
        this.innerHTML = (
            `<ltc-dropdown placement="bottom-end">
                <ltc-button
                    data-slot="trigger"
                    color="primary"
                    caret
                    ${disabled ? 'disabled' : ''}
                    title="${esc(title)}">
                    <ltc-icon data-slot="prefix" name="plus-lg"></ltc-icon>
                    ${L`Add exporter`}
                </ltc-button>
                <ltc-menu>${this.renderMenu()}</ltc-menu>
            </ltc-dropdown>
            ${this.error ? `<p role="alert">${escapeHTML(this.error)}</p>` : ''}`
        );
    }
}

customElements.define('cm-add-exporter', AddExporter);
