import { ESTIMATE_SETTING_IDS } from '../cardEstimates/cardEstimateSettings.js';

const L = localize('game-magic');

const cardDisplaySettings = [
    { id: 'suggestOracleTags', label: L`Suggest card tags`, defaultValue: false },
    {
        id: ESTIMATE_SETTING_IDS.speed,
        label: L`Show estimated speed`,
        defaultValue: true
    },
    {
        id: ESTIMATE_SETTING_IDS.winRate,
        label: L`Show estimated WR%`,
        defaultValue: true
    },
    {
        id: ESTIMATE_SETTING_IDS.powerScore,
        label: L`Show power score`,
        defaultValue: true
    }
];

export default class MagicEditorSettings extends CardMagicianSettings {
    static id = 'cm-magic-editor-settings';
    static parentId = 'cm-application-settings';
    static label = L`Card Display`;
    static groupWeight = 190;

    static search(query) {
        return cardDisplaySettings.filter(field => this.fieldMatches(field, query));
    }

    get model() {
        return activeGame.config;
    }

    bind() {
        this.on('change', event => {
            const control = event.target.closest('ltc-checkbox');
            if (control) this.changeSetting(control);
        });
    }

    changeSetting(control) {
        const setting = cardDisplaySettings.find(
            ({ id }) => id === control.dataset.setting
        );
        if (!setting) return;
        return this.model.set(setting.id, control.checked);
    }

    renderSetting({ id, label, defaultValue }) {
        const enabled = this.model.get(id, defaultValue) ?? defaultValue;
        const checked = enabled ? 'checked' : '';
        return `<ltc-checkbox variant="switch" data-setting="${id}" ${checked}>
            ${label}
        </ltc-checkbox>`;
    }

    render() {
        const controls = cardDisplaySettings
            .map(setting => this.renderSetting(setting)).join('');
        this.innerHTML = `
            <p class="text-muted">${L`These preferences apply across Magic projects.`}</p>
            <div class="field-group">${controls}</div>`;
    }
}
