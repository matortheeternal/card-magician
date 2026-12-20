import { MODEL_FOLDER_CONFIG_KEY } from '../../import/images/MagicCardImageImporter.js';

const L = localize('game-magic');

export default class CardImageImportSettings extends CardMagicianSettings {
    static id = 'cm-magic-card-image-import-settings';
    static parentId = 'cm-application-settings';
    static label = L`Card Image Import`;
    static groupWeight = 125;

    static search(query) {
        const field = { label: L`Card Image Import`, description: L`Model folder` };
        return this.fieldMatches(field, query) ? [field] : [];
    }

    get input() {
        return this.querySelector('.model-folder');
    }

    render() {
        const intro = L([
            'Card images are read with the MTGRR models. They are downloaded the '
            + 'first time you import card images, or you can choose a folder that '
            + 'holds them.'
        ]);
        this.innerHTML = (
            `<p class="text-muted">${intro}</p>
            <sl-input class="model-folder" clearable
                label="${L`Model folder`}"
                placeholder="${L`Download the models`}">
            </sl-input>
            <p>
                <sl-button data-click-action="locate">
                    <sl-icon slot="prefix" name="folder2-open"></sl-icon>
                    ${L`Choose Model Folder`}
                </sl-button>
            </p>`
        );
        this.input.value = activeGame.config.get(MODEL_FOLDER_CONFIG_KEY, '');
    }

    bind() {
        this.input.addEventListener('sl-change', () => this.save());
        this.input.addEventListener('sl-clear', () => this.save());
        this.handleEvents('click', { locate: () => this.locate() });
    }

    async save() {
        await activeGame.config.set(MODEL_FOLDER_CONFIG_KEY, this.input.value.trim());
    }

    async locate() {
        const folder = await activeGame.platform.openFolderDialog(L`Choose Model Folder`);
        if (!folder) return;
        this.input.value = folder;
        await this.save();
    }
}
