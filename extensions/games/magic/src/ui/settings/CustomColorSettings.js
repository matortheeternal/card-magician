import '../editCustomColor/EditProjectColor.js';
import '../editCustomColor/EditCardskinColor.js';
import customColorEntries from '../../domain/colors/customColorEntries.js';
import CustomColorEntry from '../../domain/colors/CustomColorEntry.js';

const L = localize('game-magic');
const CARDSKIN_COLOR_EDITOR = 'cm-edit-cardskin-color';
const PROJECT_COLOR_EDITOR = 'cm-edit-project-color';

export default class CustomColorSettings extends CardMagicianSettings {
    static id = 'cm-custom-color-settings';
    static parentId = 'cm-project-settings';
    static label = L`Custom Colors`;
    static groupWeight = 115;

    static search() {
        return [];
    }

    bind() {
        this.handleEvents('click', {
            addColor: () => this.addColor()
        });
        this.addEventListener('cm-field-changed', () => this.colorsChanged());
        this.addEventListener('toggle-color', event => {
            this.toggleColor(event.target, event.detail.enabled);
        });
        this.addEventListener('delete-symbol', event => {
            this.manager.remove(event.detail.symbol);
            this.updateNoContentPrompt();
            this.colorsChanged();
        });
    }

    get manager() {
        return activeGame.customColorManager;
    }

    get customSymbols() {
        return activeGame.customManaSymbols;
    }

    get itemsContainer() {
        return this.querySelector('.items-container');
    }

    get colorEditors() {
        return [...this.itemsContainer.children];
    }

    get noContentPrompt() {
        return this.querySelector('.no-content-prompt');
    }

    updateNoContentPrompt() {
        this.noContentPrompt.hidden = this.colorEditors.length > 0;
    }

    createEditor(entry) {
        const tag = entry.isFromCardskin ? CARDSKIN_COLOR_EDITOR : PROJECT_COLOR_EDITOR;
        const editor = document.createElement(tag);
        editor.entry = entry;
        return editor;
    }

    renderColors() {
        const entries = customColorEntries(this.manager.collection, activeGame.cardskins);
        for (const entry of entries)
            this.itemsContainer.appendChild(this.createEditor(entry));
    }

    render() {
        this.innerHTML = (
            `<div class="header">
                <p class="text-muted">
                    ${L`Add colors for mana costs, or enable colors from cardskins.`}
                </p>
                <sl-button data-click-action="addColor" variant="primary">
                    <sl-icon slot="prefix" name="plus-lg"></sl-icon>
                    ${L`Add Color`}
                </sl-button>
            </div>
            <div class="items-container"></div>
            <div class="no-content-prompt">
                <h2>${L`No custom colors found.`}</h2>
            </div>`
        );
        this.renderColors();
        this.updateNoContentPrompt();
        this.showRegistrations();
    }

    async addColor() {
        const entry = CustomColorEntry.createProjectColor(this.manager);
        this.itemsContainer.appendChild(this.createEditor(entry));
        this.updateNoContentPrompt();
        await this.colorsChanged();
    }

    async toggleColor(editor, enabled) {
        editor.entry.setEnabled(enabled, this.manager);
        editor.replaceWith(this.createEditor(editor.entry));
        await this.colorsChanged();
    }

    showRegistrations() {
        for (const editor of this.colorEditors) {
            if (!editor.entry.isEnabled) continue;
            editor.showRegistration(this.customSymbols.errorFor(editor.symbol));
        }
    }

    async colorsChanged() {
        this.manager.scheduleSave();
        await activeGame.refreshProjectCollections();
        this.showRegistrations();
    }
}
