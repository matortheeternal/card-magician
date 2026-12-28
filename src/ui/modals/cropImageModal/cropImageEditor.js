import html from './editor.html.js';
import CropGrip from './drag/CropGrip.js';
import createCropDrag from './drag/createCropDrag.js';

const L = localize('crop-image-modal');

export default class CropImageEditor extends HTMLElement {
    dragging = null;

    constructor() {
        super();
        this.onInput = this.onInput.bind(this);
        this.onPointerUp = this.onPointerUp.bind(this);
        this.onPointerDown = this.onPointerDown.bind(this);
        this.onPointerMove = this.onPointerMove.bind(this);
    }

    connectedCallback() {
        this.render();
        this.bind();
        this.updateImage();
        this.publishCrop();
    }

    bind() {
        this.modal = this.closest('cm-crop-image-modal');
        this.image = this.querySelector('img');
        this.imageInfo = this.querySelector('.image-info');
        this.cropInfo = this.querySelector('.crop-info');
        this.addEventListener('input', this.onInput);
        this.addEventListener('pointerup', this.onPointerUp);
        this.addEventListener('pointerdown', this.onPointerDown);
        this.addEventListener('pointermove', this.onPointerMove);
    }

    get value() {
        return this.modal.value;
    }

    get container() {
        return this.querySelector('.crop-container');
    }

    get cropBox() {
        return this.querySelector('.crop-box');
    }

    get realCrop() {
        return this.modal.realCrop;
    }

    updateRealCrop() {
        const crop = this.value.crop;
        const scale = this.value.scale;
        this.realCrop.width = Math.round(crop.width * scale);
        this.realCrop.height = Math.round(crop.height * scale);
        this.realCrop.xOffset = Math.round(crop.xOffset * scale);
        this.realCrop.yOffset = Math.round(crop.yOffset * scale);
        this.modal.updatePreview();
    }

    updateCropBox() {
        const crop = this.value.crop;
        this.cropBox.style.top = `${crop.yOffset + 6}px`;
        this.cropBox.style.left = `${crop.xOffset + 6}px`;
        this.cropBox.style.width = `${crop.width}px`;
        this.cropBox.style.height = `${crop.height}px`;
    }

    publishCrop() {
        this.updateCropBox();
        this.updateRealCrop();
        this.updateCropInfo();
    }

    updateImage() {
        this.image.src = this.value.imageUrl;
        this.image.width = this.value.width;
        this.image.height = this.value.height;
        this.updateImageInfo();
    }

    updateCropInfo() {
        const inputs = this.cropInfo.querySelectorAll('cm-inline-input');
        inputs.forEach(input => {
            input.value = this.realCrop[input.dataset.cropKey];
        });
    }

    updateImageInfo() {
        this.imageInfo.innerHTML = (
            `<div>
                <span>${L`Image`}&nbsp;</span>
                <span>${this.modal.realWidth}</span>
                <span>x</span>
                <span>${this.modal.realHeight},</span>
            </div>
            <div>
                <span>${L`scaled to`}&nbsp;</span>
                <span>${this.value.width}</span>
                <span>x</span>
                <span>${this.value.height}</span>
            </div>`
        );
    }

    render() {
        this.innerHTML = html;
    }

    gripAt(event) {
        if (!this.container.contains(event.target)) return null;
        const rect = this.image.getBoundingClientRect();
        const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
        return CropGrip.at(point, this.value.crop);
    }

    onPointerDown(event) {
        const grip = this.gripAt(event);
        if (!grip) return;
        event.preventDefault();
        event.stopPropagation();
        this.dragging = {
            drag: createCropDrag(grip, this.value.crop.clone(), this.modal.cropBounds),
            startX: event.clientX,
            startY: event.clientY
        };
        this.setPointerCapture(event.pointerId);
    }

    onPointerMove(event) {
        if (!this.dragging) {
            this.container.style.cursor = this.gripAt(event)?.cursor ?? '';
            return;
        }
        const { drag, startX, startY } = this.dragging;
        drag.apply(this.value.crop, event.clientX - startX, event.clientY - startY, {
            sizeAroundCenter: event.ctrlKey,
            keepAspectRatio: event.shiftKey || this.modal.aspectRatioLocked
        });
        this.publishCrop();
    }

    onPointerUp(event) {
        if (!this.dragging) return;
        this.releasePointerCapture(event.pointerId);
        event.stopPropagation();
        event.preventDefault();
        this.dragging = null;
    }

    onInput(event) {
        const input = event.target.closest('cm-inline-input');
        const cropKey = input?.dataset?.cropKey;
        if (!cropKey) return;
        const parsedValue = parseFloat(input.value) || 0;
        this.value.crop[cropKey] = parsedValue / this.value.scale;
        this.modal.clampCrop();
        input.value = Math.round(this.value.crop[cropKey] * this.value.scale);
        this.publishCrop();
    }
}

customElements.define('cm-crop-image-editor', CropImageEditor);
