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
            this.borderColorsChanged();
        });
    }

    get manager() {
        return activeGame.customBorderColorManager;
    }

    get model() {
        return this.manager.collection;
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
            <div class="items-container"></div>`
        );
        this.renderBorderColors();
    }

    addBorderColor() {
        this.renderBorderColor(this.manager.create());
        this.borderColorsChanged();
    }

    borderColorsChanged() {
        this.manager.scheduleSave();
        activeGame.borderColors.changed();
    }
}
