import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import { appearanceSection, quickAppearanceSection } from './appearanceFields.js';
import { layoutSection } from './layoutFields.js';

const L = localize('appearance');
const report = createReporter({ unit: 'AppearanceSettings' });

function visibleSections() {
    return [appearanceSection, layoutSection].filter(section => !section.hide?.());
}

function sectionFieldValues(section, model) {
    return Object.fromEntries(section.fields.map(({ id }) => [id, model[id]]));
}

export default class AppearanceSettings extends CardMagicianSettings {
    static id = 'cm-appearance-settings';
    static parentId = 'cm-application-settings';
    static label = L`Appearance`;
    static groupWeight = 200;

    static search(query) {
        return visibleSections().flatMap(section => section.fields)
            .filter(field => this.fieldMatches(field, query));
    }

    get sections() {
        if (this.hasAttribute('compact')) return [quickAppearanceSection];
        return visibleSections();
    }

    get fields() {
        return this.sections.flatMap(section => section.fields);
    }

    connectedCallback() {
        this.model = Object.assign({}, ...this.sections.map(section => section.load()));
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
                    <ltc-button color="warning" variant="outline"
                        data-click-action="reset">
                        ${L`Reset to defaults`}
                    </ltc-button>
                </footer>
            </form>
        `;
    }

    bind() {
        this.on('cm-field-changed', ({ detail }) => {
            return this.save(this.sectionOf(detail.fieldId));
        });
        this.handleEvents('click', { reset: () => this.reset() });
    }

    sectionOf(fieldId) {
        return this.sections.find(section => {
            return section.fields.some(field => field.id === fieldId);
        });
    }

    reset() {
        for (const section of this.sections) this.resetSectionModel(section);
        changed(this.model);
        return Promise.all(this.sections.map(section => this.save(section)));
    }

    resetSectionModel(section) {
        for (const { id } of section.fields) this.model[id] = section.defaults[id];
    }

    async save(section) {
        try {
            await section.save(sectionFieldValues(section, this.model));
        } catch (error) {
            toast.error(section.saveError());
            report(`save-${section.id}`, error);
        }
    }
}

registerSettings(AppearanceSettings);
