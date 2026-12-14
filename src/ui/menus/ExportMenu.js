import { registerHotkey } from '../systems/hotkeyBindings.js';
import ReactiveMenu from './ReactiveMenu.js';
import { onActiveProjectChanged } from '../../domain/projects/projectManager.js';
import { getExporter, hasExporter } from '../../domain/export/exporterManager.js';
import { watch } from '../../shared/reactivity.js';
import { executeAction } from '../systems/actionSystem.js';
import platform from '../../shared/platformAdapter.js';

const L = localize('title-bar');

const exportAll = registerHotkey(
    'export', 'export-all', () => L`Export All`, 'Ctrl+Shift+A',
    () => executeAction('run-exporter', 'all')
);
const configure = registerHotkey(
    'export', 'configure-exporters', () => L`Configure Exporters`, 'Ctrl+Shift+E',
    () => executeAction('open-settings', 'cm-configure-exporters')
);
const publishProject = registerHotkey(
    'export', 'publish-project', () => L`Publish`, 'Ctrl+Shift+P',
    () => executeAction('publish-project')
);

export default class ExportMenu extends ReactiveMenu {
    id = 'export';
    title = L`Export`;

    constructor() {
        super();
        this.subscribe();
    }

    subscribe() {
        onActiveProjectChanged(project => {
            this.unwatch?.();
            this.unwatch = watch(project, 'export', () => changed(this));
            changed(this);
        });
    }

    get exporterMenuItems() {
        return Object.keys(activeProject.export)
            .filter(hasExporter)
            .map(exporterId => {
                const exporter = getExporter(exporterId);
                return this.menuItem(L`Export ${exporter.label}`, () => {
                    executeAction('run-exporter', exporterId);
                });
            });
    }

    get publishItems() {
        if (!platform.canPublish) return [];
        return [
            this.hotkeyItem(publishProject),
            this.DIVIDER
        ];
    }

    get publishSettingsItems() {
        if (!platform.canPublish) return [];
        return [
            this.menuItem(
                L`Configure Publishing`,
                () => executeAction('open-settings', 'cm-project-publishing')
            )
        ];
    }

    get items() {
        return [
            ...this.publishItems,
            this.hotkeyItem(exportAll),
            ...this.exporterMenuItems,
            this.DIVIDER,
            this.hotkeyItem(configure),
            ...this.publishSettingsItems
        ];
    }
}
