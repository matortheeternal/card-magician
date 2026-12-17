import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import platform from '../../shared/platformAdapter.js';
import {
    DEFAULT_MTGRR_FOLDER,
    MTGRR_FOLDER_CONFIG_KEY
} from '../../domain/import/images/importCardImages.js';

const L = localize('settings');

export default class MtgrrSettings extends CardMagicianSettings {
    static id = 'cm-mtgrr-settings';
    static parentId = 'cm-application-settings';
    static label = L`Card Image Import`;
    static groupWeight = 125;

    static hide() {
        return !platform.canLaunchExternalEditors;
    }

    static search(query) {
        const field = {
            label: L`MTGRR folder`,
            description: L`Local MTGRR reader path for importing card images`
        };
        return this.fieldMatches(field, query) ? [field] : [];
    }

    get input() {
        return this.querySelector('.mtgrr-folder');
    }

    render() {
        const intro = L`Choose the local MTGRR folder used to read card images.`;
        this.innerHTML = (
            `<p class="text-muted">${intro}</p>
            <sl-input class="mtgrr-folder" clearable
                label="${L`MTGRR folder`}"
                placeholder="${DEFAULT_MTGRR_FOLDER}">
            </sl-input>
            <p>
                <sl-button data-click-action="locate">
                    <sl-icon slot="prefix" name="folder2-open"></sl-icon>
                    ${L`Browse...`}
                </sl-button>
            </p>`
        );
        this.input.value = activeGame?.config?.get(
            MTGRR_FOLDER_CONFIG_KEY, DEFAULT_MTGRR_FOLDER
        ) ?? DEFAULT_MTGRR_FOLDER;
    }

    bind() {
        this.input.addEventListener('sl-change', () => this.save());
        this.input.addEventListener('sl-clear', () => this.save());
        this.handleEvents('click', {
            locate: () => this.locate()
        });
    }

    async save() {
        const value = this.input.value.trim();
        await activeGame?.config?.set(
            MTGRR_FOLDER_CONFIG_KEY, value || DEFAULT_MTGRR_FOLDER
        );
    }

    async locate() {
        const folder = await platform.openFolderDialog(L`Select MTGRR folder`);
        if (!folder) return;
        this.input.value = folder;
        await this.save();
    }
}

registerSettings(MtgrrSettings);
