import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import {
    appearanceDefaults, appearanceOptions
} from '../appearance/appearanceOptions.js';
import { getAppearance, updateAppearance } from '../appearance/appearance.js';
import { getColumnArrangement } from '../cardListColumns/cardListColumns.js';
import {
    resetColumnLayout, updateColumnLayout
} from '../cardListColumns/columnPreferences.js';

const L = localize('card-list-settings');
const report = createReporter({ unit: 'CardListSettings' });

const appearanceFields = [
    {
        id: 'density',
        label: L`Density`,
        description: L`Adjust spacing in the card list.`
    },
    {
        id: 'rowColors',
        label: L`Row colors`,
        description: L`Color card list rows by the card's colors.`
    }
].map(field => ({ ...field, type: 'radio', options: appearanceOptions[field.id] }));

const columnsField = {
    id: 'columns',
    type: 'columnlist',
    label: L`Columns`,
    description: L`Choose which columns the card list shows.
        Drag columns or use the arrows to reorder them.`
};

const fields = [...appearanceFields, columnsField];

function columnsModel(game) {
    return getColumnArrangement(game).map(({ column, visible }) => ({
        id: column.id, label: column.title ?? column.label, visible
    }));
}

export default class CardListSettings extends CardMagicianSettings {
    static id = 'cm-card-list-settings';
    static parentId = 'cm-application-settings';
    static label = L`Cards List`;
    static groupWeight = 195;

    static search(query) {
        return this.availableFields.filter(field => this.fieldMatches(field, query));
    }

    static get availableFields() {
        return window.activeGame ? fields : appearanceFields;
    }

    get fields() {
        return CardListSettings.availableFields;
    }

    get savers() {
        return {
            density: () => this.saveAppearance(),
            rowColors: () => this.saveAppearance(),
            columns: () => this.saveColumns()
        };
    }

    get appearanceValues() {
        return Object.fromEntries(appearanceFields.map(({ id }) => [id, this.model[id]]));
    }

    connectedCallback() {
        this.model = { ...getAppearance() };
        if (window.activeGame) this.model.columns = columnsModel(activeGame);
        super.connectedCallback();
    }

    render() {
        const fieldsHTML = this.fields
            .map(({ id }) => `<form-field field-id="${id}"></form-field>`).join('');
        this.innerHTML = `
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
        this.on('cm-field-changed', ({ detail }) => this.savers[detail.fieldId]());
        this.handleEvents('click', { reset: () => this.reset() });
    }

    async reset() {
        for (const { id } of appearanceFields) this.model[id] = appearanceDefaults[id];
        await Promise.all([this.saveAppearance(), this.resetColumns()]);
        changed(this.model);
    }

    async saveAppearance() {
        try {
            await updateAppearance(this.appearanceValues);
        } catch (error) {
            toast.error(L`Could not save card list settings.`);
            report('saveAppearance', error);
        }
    }

    async saveColumns() {
        try {
            await updateColumnLayout(activeGame.id, this.model.columns);
        } catch (error) {
            toast.error(L`Could not save card list columns.`);
            report('saveColumns', error);
        }
    }

    async resetColumns() {
        if (!window.activeGame) return;
        try {
            await resetColumnLayout(activeGame.id);
            this.model.columns = columnsModel(activeGame);
        } catch (error) {
            toast.error(L`Could not reset card list columns.`);
            report('resetColumns', error);
        }
    }
}

registerSettings(CardListSettings);
