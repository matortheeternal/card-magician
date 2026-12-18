import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import platform from '../../shared/platformAdapter.js';
import {
    exportPreferenceDefaults, loadExportPreferences, updateExportPreferences
} from '../../domain/export/renderWorkers/exportPreferences.js';
import {
    RENDER_WORKER_SETTINGS
} from '../../domain/export/renderWorkers/renderWorkerCount.js';

const L = localize('export-settings');
const report = createReporter({ unit: 'ExportSettings' });

function workerOptionName(setting) {
    if (setting === 'auto') return L`Automatic`;
    if (setting === 'off') return L`Off`;
    return setting;
}

const fields = [{
    id: 'renderWorkers',
    type: 'select',
    label: L`Background render windows`,
    description: L`Card images are rendered in hidden windows alongside the main
        window, each using a processor core of its own. Automatic picks a number
        from your processor and free memory. Small exports use fewer windows.`,
    options: RENDER_WORKER_SETTINGS.map(id => ({ id, name: workerOptionName(id) }))
}];

export default class ExportSettings extends CardMagicianSettings {
    static id = 'cm-export-settings';
    static parentId = 'cm-application-settings';
    static label = L`Exporting`;
    static groupWeight = 150;

    static hide() {
        return !platform.canUseRenderWorkers;
    }

    static search(query) {
        return fields.filter(field => this.fieldMatches(field, query));
    }

    get fields() {
        return fields;
    }

    connectedCallback() {
        this.model = { ...exportPreferenceDefaults };
        super.connectedCallback();
        void this.load();
    }

    async load() {
        Object.assign(this.model, await loadExportPreferences());
        changed(this.model);
    }

    render() {
        const fieldsHTML = fields
            .map(({ id }) => `<form-field field-id="${id}"></form-field>`).join('');
        this.innerHTML = `<form>${fieldsHTML}</form>`;
    }

    bind() {
        this.on('cm-field-changed', () => this.save());
    }

    async save() {
        try {
            await updateExportPreferences({ renderWorkers: this.model.renderWorkers });
        } catch (error) {
            toast.error(L`Could not save export settings.`);
            report('save', error);
        }
    }
}

registerSettings(ExportSettings);
