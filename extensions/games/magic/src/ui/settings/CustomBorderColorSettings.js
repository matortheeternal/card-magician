import './customBorderColorSettings.css';
import '../editCustomBorderColor/EditCustomBorderColor.js';

const L = localize('game-magic');

export default class CustomBorderColorSettings extends CardMagicianSettings {
    static id = 'cm-custom-border-color-settings';
    static parentId = 'cm-project-settings';
    static label = L`Custom Border Colors`;
    static groupWeight = 140;

    static search() {
        return [];
    }

    bind() {
        this.handleEvents('click', {
            addBorderColor: () => this.addBorderColor()
        });
        this.addEventListener('cm-field-changed', () => this.borderColorsChanged());
        this.addEventListener('delete-border-color', event => {
            this.manager.remove(event.detail.borderColor);
            this.updateNoContentPrompt();
            this.borderColorsChanged();
        });
    }

    get manager() {
        return activeGame.customBorderColorManager;
    }

    get model() {
        return this.manager.collection;
    }

    get noContentPrompt() {
        return this.querySelector('.no-content-prompt');
    }

    updateNoContentPrompt() {
        this.noContentPrompt.hidden = this.model.length > 0;
    }

    get itemsContainer() {
        return this.querySelector('.items-container');
    }

    renderBorderColor(borderColor) {
        const element = document.createElement('cm-edit-custom-border-color');
        element.borderColor = borderColor;
        this.itemsContainer.appendChild(element);
    }

    renderBorderColors() {
        for (const borderColor of this.model)
            this.renderBorderColor(borderColor);
    }

    render() {
        this.innerHTML = (
            `<div class="header">
                <p class="text-muted">
                    ${L`Create border colors to choose alongside the built-in borders.`}
                </p>
                <sl-button data-click-action="addBorderColor" variant="primary">
                    <sl-icon slot="prefix" name="plus-lg"></sl-icon>
                    ${L`Add Border Color`}
                </sl-button>
            </div>
            <div class="items-container"></div>
            <div class="no-content-prompt">
                <h2>${L`No custom border colors found.`}</h2>
            </div>`
        );
        this.renderBorderColors();
        this.updateNoContentPrompt();
    }

    addBorderColor() {
        this.renderBorderColor(this.manager.create());
        this.updateNoContentPrompt();
        this.borderColorsChanged();
    }

    borderColorsChanged() {
        this.manager.scheduleSave();
        activeGame.borderColors.changed();
    }
}
