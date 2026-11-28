import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import {
    appearanceDefaults, appearanceOptions
} from '../appearance/appearanceOptions.js';
import { getAppearance, updateAppearance } from '../appearance/appearance.js';
import { escapeHTML } from '../../shared/htmlUtils.js';

const L = localize('appearance');
const report = createReporter({ unit: 'AppearanceSettings' });

function renderThemeOption({ id, name }) {
    return `
        <span aria-hidden="true" class="theme-swatches">
            <span data-appearance-theme="${id}" data-appearance-scheme="light"></span>
            <span data-appearance-theme="${id}" data-appearance-scheme="dark"></span>
        </span>
        ${escapeHTML(name)}
    `;
}

const fields = [
    { id: 'scheme', label: L`Color scheme` },
    { id: 'theme', label: L`Theme`, renderOption: renderThemeOption },
    {
        id: 'density',
        label: L`Card list density`,
        description: L`Adjust spacing in the card list.`
    },
    {
        id: 'contrast',
        label: L`Contrast`,
        description: L`Strengthen text, field borders, selection, and focus.`
    }
].map(field => ({ ...field, type: 'radio', options: appearanceOptions[field.id] }));

export default class AppearanceSettings extends CardMagicianSettings {
    static id = 'cm-appearance-settings';
    static parentId = 'cm-application-settings';
    static label = L`Appearance`;
    static groupWeight = 10;

    static search(query) {
        return fields.filter(field => this.fieldMatches(field, query));
    }

    get fields() {
        return fields;
    }

    get status() {
        return this.querySelector('output');
    }

    connectedCallback() {
        this.model = { ...getAppearance() };
        super.connectedCallback();
    }

    render() {
        this.innerHTML = `
            <header><h1>${AppearanceSettings.label}</h1></header>
            <form>
                ${fields.map(({ id }) => `<form-field field-id="${id}"></form-field>`)
                    .join('')}
                <footer>
                    <sl-button variant="warning" outline data-click-action="reset">
                        ${L`Reset to defaults`}
                    </sl-button>
                    <output role="status"></output>
                </footer>
            </form>
        `;
    }

    bind() {
        this.on('cm-field-changed', () => this.save());
        this.handleEvents('click', { reset: () => this.reset() });
    }

    reset() {
        Object.assign(this.model, appearanceDefaults);
        changed(this.model);
        return this.save();
    }

    async save() {
        this.status.textContent = '';
        try {
            await updateAppearance(this.model);
        } catch (error) {
            this.status.textContent = L`Could not save appearance settings.`;
            report('save', error);
        }
    }
}

registerSettings(AppearanceSettings);
