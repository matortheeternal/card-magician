import './customStampSettings.css';
import '../editCustomStamp/EditCustomStamp.js';

const L = localize('game-magic');

export default class CustomStampSettings extends CardMagicianSettings {
    static id = 'cm-custom-stamp-settings';
    static parentId = 'cm-project-settings';
    static label = L`Custom Stamps`;
    static groupWeight = 110;

    static search() {
        return [];
    }

    bind() {
        this.handleEvents('click', {
            addStamp: () => this.addStamp()
        });
        this.addEventListener('cm-field-changed', () => this.stampsChanged());
        this.addEventListener('delete-stamp', event => {
            this.manager.remove(event.detail.stamp);
            this.updateNoContentPrompt();
            this.stampsChanged();
        });
    }

    get manager() {
        return activeGame.customStampManager;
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

    get stampEditors() {
        return [...this.itemsContainer.children];
    }

    renderStamp(stamp) {
        const element = document.createElement('cm-edit-custom-stamp');
        element.stamp = stamp;
        this.itemsContainer.appendChild(element);
    }

    renderStamps() {
        for (const stamp of this.model)
            this.renderStamp(stamp);
    }

    render() {
        this.innerHTML = (
            `<div class="header">
                <p class="text-muted">
                    ${L`Create and manage custom security stamps.`}
                </p>
                <sl-button data-click-action="addStamp" variant="primary">
                    <sl-icon slot="prefix" name="plus-lg"></sl-icon>
                    ${L`Add Stamp`}
                </sl-button>
            </div>
            <div class="items-container"></div>
            <div class="no-content-prompt">
                <h2>${L`No custom stamps found.`}</h2>
            </div>`
        );
        this.renderStamps();
        this.updateNoContentPrompt();
    }

    async addStamp() {
        const stamp = this.manager.create();
        this.renderStamp(stamp);
        this.updateNoContentPrompt();
        await this.stampsChanged();
    }

    async stampsChanged() {
        this.manager.scheduleSave();
        await activeGame.stamps.refresh();
        for (const editor of this.stampEditors)
            editor.showPreview();
    }
}
