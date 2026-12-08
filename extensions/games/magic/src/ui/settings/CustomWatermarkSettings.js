import './customWatermarkSettings.css';
import '../editCustomWatermark/EditCustomWatermark.js';

const L = localize('game-magic');

export default class CustomWatermarkSettings extends CardMagicianSettings {
    static id = 'cm-custom-watermark-settings';
    static parentId = 'cm-project-settings';
    static label = L`Custom Watermarks`;
    static groupWeight = 115;

    static search() {
        return [];
    }

    bind() {
        this.handleEvents('click', {
            addWatermark: () => this.addWatermark()
        });
        this.addEventListener('cm-field-changed', () => this.watermarksChanged());
        this.addEventListener('delete-watermark', event => {
            this.manager.remove(event.detail.watermark);
            this.updateNoContentPrompt();
            this.watermarksChanged();
        });
    }

    get manager() {
        return activeGame.customWatermarkManager;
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

    renderWatermark(watermark) {
        const element = document.createElement('cm-edit-custom-watermark');
        element.watermark = watermark;
        this.itemsContainer.appendChild(element);
    }

    renderWatermarks() {
        for (const watermark of this.model)
            this.renderWatermark(watermark);
    }

    render() {
        this.innerHTML = (
            `<div class="header">
                <p class="text-muted">
                    ${L`Create and manage custom watermarks.`}
                </p>
                <sl-button data-click-action="addWatermark" variant="primary">
                    <sl-icon slot="prefix" name="plus-lg"></sl-icon>
                    ${L`Add Watermark`}
                </sl-button>
            </div>
            <div class="items-container"></div>
            <div class="no-content-prompt">
                <h2>${L`No custom watermarks found.`}</h2>
            </div>`
        );
        this.renderWatermarks();
        this.updateNoContentPrompt();
    }

    addWatermark() {
        const watermark = this.manager.create();
        this.renderWatermark(watermark);
        this.updateNoContentPrompt();
        this.watermarksChanged();
    }

    watermarksChanged() {
        this.manager.scheduleSave();
        activeGame.watermarks.changed();
    }
}
