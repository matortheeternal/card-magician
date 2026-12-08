import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import {
    CARD_ZOOM_RANGE, layoutDefaults, layoutOptions
} from '../layout/layoutOptions.js';
import { getLayout, updateLayout } from '../layout/workspaceLayout.js';

const L = localize('workspace-layout');
const report = createReporter({ unit: 'LayoutSettings' });

const fields = [
    {
        id: 'uiZoom',
        type: 'radio',
        label: L`Interface zoom`,
        description: L`Scale the whole application.`,
        options: layoutOptions.uiZoom
    },
    {
        id: 'cardZoom',
        type: 'number',
        label: L`Card preview size (%)`,
        description: L`Leave empty to fit the card to the preview.
            You can also drag the edge of the card preview.`,
        placeholder: L`Auto`,
        min: CARD_ZOOM_RANGE.min,
        max: CARD_ZOOM_RANGE.max,
        step: 5
    },
    {
        id: 'paneLayout',
        type: 'radio',
        label: L`Pane layout`,
        description: L`Arrange the card preview, card list, and card editor.`,
        options: layoutOptions.paneLayout
    }
];

export default class LayoutSettings extends CardMagicianSettings {
    static id = 'cm-layout-settings';
    static parentId = 'cm-application-settings';
    static label = L`Layout`;
    static groupWeight = 190;

    static hide() {
        return document.body.classList.contains('layout-mobile');
    }

    static search(query) {
        return fields.filter(field => this.fieldMatches(field, query));
    }

    get fields() {
        return fields;
    }

    connectedCallback() {
        this.model = { ...getLayout() };
        super.connectedCallback();
    }

    render() {
        const fieldsHTML = fields
            .map(({ id }) => `<form-field field-id="${id}"></form-field>`).join('');
        this.innerHTML = `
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
        this.on('cm-field-changed', ({ detail }) => {
            return this.save({ [detail.fieldId]: detail.newValue });
        });
        this.handleEvents('click', { reset: () => this.reset() });
    }

    reset() {
        Object.assign(this.model, layoutDefaults);
        changed(this.model);
        return this.save(layoutDefaults);
    }

    async save(values) {
        try {
            await updateLayout(values);
        } catch (error) {
            toast.error(L`Could not save layout settings.`);
            report('save', error);
        }
    }
}

registerSettings(LayoutSettings);
