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
        id: 'rowColors',
        label: L`Card list colors`,
        description: L`Color card list rows by the card's colors.`
    },
    {
        id: 'contrast',
        label: L`Contrast`,
        description: L`Strengthen text, field borders, selection, and focus.`
    }
].map(field => ({ ...field, type: 'radio', options: appearanceOptions[field.id] }));

const QUICK_EXCLUDED = new Set(['density', 'rowColors']);
const quickFields = fields.filter(field => !QUICK_EXCLUDED.has(field.id)).map(field => (
    field.id === 'theme' ? { ...field, type: 'select' } : field
));

export default class AppearanceSettings extends CardMagicianSettings {
    static id = 'cm-appearance-settings';
    static parentId = 'cm-application-settings';
    static label = L`Appearance`;
    static groupWeight = 200;

    static search(query) {
        return fields.filter(field => this.fieldMatches(field, query));
    }

    get fields() {
        return this.hasAttribute('compact') ? quickFields : fields;
    }

    connectedCallback() {
        this.model = { ...getAppearance() };
        super.connectedCallback();
    }

    render() {
        const fieldsHTML = this.fields
            .map(({ id }) => `<form-field field-id="${id}"></form-field>`).join('');
        const heading = this.hasAttribute('compact')
            ? `<h2>${AppearanceSettings.label}</h2>` : '';
        this.innerHTML = `
            ${heading}
            <form>
                ${fieldsHTML}
                <footer>
                    <sl-button variant="warning" outline data-click-action="reset">
                        ${L`Reset to defaults`}
                    </sl-button>
                </footer>
            </form>
        `;
    }

    bind() {
        this.on('cm-field-changed', () => this.save());
        this.handleEvents('click', { reset: () => this.reset() });
    }

    reset() {
        for (const { id } of this.fields) this.model[id] = appearanceDefaults[id];
        changed(this.model);
        return this.save();
    }

    async save() {
        try {
            await updateAppearance(this.model);
        } catch (error) {
            toast.error(L`Could not save appearance settings.`);
            report('save', error);
        }
    }
}

registerSettings(AppearanceSettings);
