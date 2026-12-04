import './customStampSettings.css';
import '../editCustomStamp/EditCustomStamp.js';

const L = localize('game-magic');

export default class CustomStampSettings extends CardMagicianSettings {
    static id = 'cm-custom-stamp-settings';
    static parentId = 'cm-magic-settings';
    static label = L`Custom Stamps`;
    static groupWeight = 0;

    static search() {
        return [];
    }

    bind() {
        this.handleEvents('click', {
            addStamp: () => this.addStamp()
        });
        this.addEventListener('delete-stamp', event => {
            this.manager.remove(event.detail.stamp);
            this.manager.scheduleSave();
        });
    }

    get manager() {
        return activeGame.customStampManager;
    }

    get model() {
        return this.manager.collection;
    }

    get itemsContainer() {
        return this.querySelector('.items-container');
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
            <div class="items-container"></div>`
        );
        this.renderStamps();
    }

    addStamp() {
        const stamp = this.manager.create();
        this.renderStamp(stamp);
        this.manager.scheduleSave();
    }
}
