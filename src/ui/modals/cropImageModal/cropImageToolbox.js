import html from './toolbox.html.js';

const L = localize('crop-image-modal');

export default class CropImageToolbox extends HTMLElement {
    connectedCallback() {
        this.render();
        this.bind();
        this.updateAspectRatioButton();
    }

    get value() {
        return this.modal.value;
    }

    get aspectRatioLocked() {
        return this.editor.aspectRatioLocked;
    }

    set aspectRatioLocked(value) {
        this.editor.aspectRatioLocked = value;
        this.updateAspectRatioButton();
    }

    bindButtons() {
        return Array.from(this.querySelectorAll('ltc-button[variant="icon"]'))
            .reduce((buttons, element) => {
                buttons[element.dataset.clickAction] = element;
                const handler = this[element.dataset.clickAction];
                if (handler) element.addEventListener('click', handler.bind(this));
                return buttons;
            }, {});
    }

    bind() {
        this.modal = this.closest('cm-crop-image-modal');
        this.editor = this.modal.querySelector('cm-crop-image-editor');
        this.buttons = this.bindButtons();
    }

    toggleAspectRatioLock() {
        this.aspectRatioLocked = !this.aspectRatioLocked;
    }

    resetCrop() {
        this.value.crop.fitAspectRatio(
            this.value.width,
            this.value.height,
            this.modal.aspectRatio
        );
        this.editor.publishCrop();
    }

    cropToImageSize() {
        this.value.crop.width = this.value.width;
        this.value.crop.height = this.value.height;
        this.value.crop.xOffset = 0;
        this.value.crop.yOffset = 0;
        this.editor.publishCrop();
    }

    centerCropVertically() {
        const { height, crop } = this.value;
        crop.yOffset = (height - crop.height) / 2;
        this.editor.publishCrop();
    }

    centerCropHorizontally() {
        const { width, crop } = this.value;
        crop.xOffset = (width - crop.width) / 2;
        this.editor.publishCrop();
    }

    updateAspectRatioButton() {
        const toggleButton = this.buttons.toggleAspectRatioLock;
        const tooltip = toggleButton.closest('ltc-tooltip');
        const label = this.aspectRatioLocked
            ? L`Unlock aspect ratio`
            : L`Lock aspect ratio`;
        toggleButton.querySelector('ltc-icon').name = this.aspectRatioLocked
            ? 'lock'
            : 'unlock';
        toggleButton.ariaLabel = label;
        tooltip.setAttribute('content', label);
    }

    render() {
        this.innerHTML = html;
    }
}

customElements.define('cm-crop-image-toolbox', CropImageToolbox);
