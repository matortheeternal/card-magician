import './customManaSymbolSettings.css';
import '../editCustomManaSymbol/EditColoredManaSymbol.js';
import '../editCustomManaSymbol/EditTypedManaSymbol.js';
import '../editCustomManaSymbol/EditNonManaSymbol.js';
import {
    customSymbolKinds, kindOf
} from '../../domain/symbols/custom/customSymbolKinds.js';

const L = localize('game-magic');

export default class CustomManaSymbolSettings extends CardMagicianSettings {
    static id = 'cm-custom-mana-symbol-settings';
    static parentId = 'cm-project-settings';
    static label = L`Custom Mana Symbols`;
    static groupWeight = 120;

    static search() {
        return [];
    }

    bind() {
        this.addKindMenu.addEventListener('sl-select', event => {
            this.addSymbol(event.detail.item.value);
        });
        this.addEventListener('cm-field-changed', () => this.symbolsChanged());
        this.addEventListener('delete-symbol', event => {
            this.manager.remove(event.detail.symbol);
            this.updateNoContentPrompt();
            this.symbolsChanged();
        });
    }

    get manager() {
        return activeGame.customManaSymbolManager;
    }

    get customSymbols() {
        return activeGame.customManaSymbols;
    }

    get addKindMenu() {
        return this.querySelector('.add-symbol sl-menu');
    }

    get availabilityText() {
        return this.querySelector('.symbol-availability');
    }

    get noContentPrompt() {
        return this.querySelector('.no-content-prompt');
    }

    updateNoContentPrompt() {
        this.noContentPrompt.hidden = this.manager.collection.length > 0;
    }

    get itemsContainer() {
        return this.querySelector('.items-container');
    }

    get symbolEditors() {
        return [...this.itemsContainer.children];
    }

    renderKindOptions() {
        return customSymbolKinds.map(({ kind, label }) =>
            `<sl-menu-item value="${kind}">${label}</sl-menu-item>`).join('');
    }

    renderSymbol(manaSymbol) {
        const kind = kindOf(manaSymbol);
        if (!kind) return;
        const element = document.createElement(kind.editorTag);
        element.symbol = manaSymbol;
        this.itemsContainer.appendChild(element);
        element.showRegistration(this.customSymbols.errorFor(manaSymbol));
    }

    renderSymbols() {
        for (const symbol of this.manager.collection)
            this.renderSymbol(symbol);
    }

    render() {
        this.innerHTML = (
            `<div class="header">
                <p class="text-muted">
                    ${L`Add mana symbols to use in mana costs and rules text.`}
                </p>
                <sl-dropdown class="add-symbol">
                    <sl-button slot="trigger" variant="primary" caret>
                        <sl-icon slot="prefix" name="plus-lg"></sl-icon>
                        ${L`Add Mana Symbol`}
                    </sl-button>
                    <sl-menu>${this.renderKindOptions()}</sl-menu>
                </sl-dropdown>
            </div>
            <p class="symbol-availability"></p>
            <div class="items-container"></div>
            <div class="no-content-prompt">
                <h2>${L`No custom mana symbols found.`}</h2>
            </div>`
        );
        this.renderSymbols();
        this.updateNoContentPrompt();
        this.renderAvailability();
    }

    availability() {
        const letters = this.customSymbols.availableLetters;
        if (!letters.length) return L`All letters are in use. Any other character works.`;
        return L`Available letters: ${letters.join(', ')}.`;
    }

    renderAvailability() {
        this.availabilityText.textContent = this.availability();
    }

    async addSymbol(kindId) {
        const kind = kindOf({ kind: kindId });
        const symbol = this.manager.create(kind.defaultName);
        kind.initialize(symbol);
        this.renderSymbol(symbol);
        this.updateNoContentPrompt();
        await this.symbolsChanged();
    }

    async symbolsChanged() {
        this.manager.scheduleSave();
        await this.customSymbols.refresh();
        for (const editor of this.symbolEditors)
            editor.showRegistration(this.customSymbols.errorFor(editor.symbol));
        this.renderAvailability();
    }
}
