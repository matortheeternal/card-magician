import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import { updatePreferences } from '../../domain/extensions/updatePreferences.js';

const L = localize('update-settings');

const fields = [{
    id: 'checkExtensionsAtStartup',
    type: 'switch',
    size: 'large',
    label: L`Check for updated extensions on startup`
}, {
    id: 'checkAppUpdatesAtStartup',
    type: 'switch',
    size: 'large',
    label: L`Check for application updates on startup`
}];

const savers = {
    checkExtensionsAtStartup: enabled => updatePreferences.setCheckAtStartup(enabled),
    checkAppUpdatesAtStartup: enabled =>
        updatePreferences.setCheckApplicationAtStartup(enabled)
};

export default class UpdateSettings extends CardMagicianSettings {
    static id = 'cm-update-settings';
    static parentId = 'cm-application-settings';
    static label = L`Updates`;
    static groupWeight = 150;

    static search(query) {
        return fields.filter(field => this.fieldMatches(field, query));
    }

    get fields() {
        return fields;
    }

    connectedCallback() {
        void this.initialize();
    }

    async initialize() {
        await updatePreferences.ready();
        this.model = {
            checkExtensionsAtStartup: updatePreferences.checkAtStartup,
            checkAppUpdatesAtStartup: updatePreferences.checkApplicationAtStartup
        };
        super.connectedCallback();
    }

    bind() {
        this.on('cm-field-changed', ({ detail }) => this.save(detail.fieldId));
    }

    save(fieldId) {
        return savers[fieldId](this.model[fieldId]);
    }

    render() {
        const fieldsHTML = fields
            .map(({ id }) => `<form-field field-id="${id}"></form-field>`).join('');
        this.innerHTML = `<form>${fieldsHTML}</form>`;
    }
}

registerSettings(UpdateSettings);
