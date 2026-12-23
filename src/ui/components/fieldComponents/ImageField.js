import FieldComponent from './FieldComponent.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';
import ImageFieldValue from '../../../domain/card/ImageFieldValue.js';
import { emit } from '../../../shared/htmlUtils.js';
import platform from '../../../shared/platformAdapter.js';
import { openModal } from '../../modals/modalManager.js';
import { createArtImageValue } from '../../../domain/artLibrary/artImageValue.js';
import { artCreditChanges } from '../../../domain/card/artCards.js';
import { renderImageField } from './imageField.html.js';

const L = localize('image-field');

function computePreviewSize(srcW, srcH, maxW, maxH) {
    const widthRatio = maxW / srcW;
    const heightRatio = maxH / srcH;
    const scale = Math.min(widthRatio, heightRatio, 1);

    return { prevW: srcW * scale, prevH: srcH * scale };
}

function getPreviewConstraints(imgEl) {
    const style = getComputedStyle(imgEl);
    const maxW = parseFloat(style.maxWidth);
    const maxH = parseFloat(style.maxHeight);

    return {
        maxWidth: isNaN(maxW) ? Infinity : maxW,
        maxHeight: isNaN(maxH) ? Infinity : maxH,
    };
}

function updateCropRegion(value, previewImgEl, cropRegion) {
    const { width: srcW, height: srcH } = value;
    const { maxWidth, maxHeight } = getPreviewConstraints(previewImgEl);
    const { prevW, prevH } = computePreviewSize(srcW, srcH, maxWidth, maxHeight);
    const xFactor = prevW / srcW;
    const yFactor = prevH / srcH;
    const srcCropW = Number(value.crop.width) || srcW;
    const srcCropH = Number(value.crop.height) || srcH;
    const srcX = Number(value.crop.xOffset) || 0;
    const srcY = Number(value.crop.yOffset) || 0;
    cropRegion.style.setProperty('width', `${srcCropW * xFactor}px`);
    cropRegion.style.setProperty('height', `${srcCropH * yFactor}px`);
    cropRegion.style.setProperty('left', `${srcX * xFactor}px`);
    cropRegion.style.setProperty('top', `${srcY * yFactor}px`);
}

function updatePopoutPreview(value, popoutPreview) {
    popoutPreview.hidden = !value.hasPopmask;
    if (!value.hasPopmask) return;
    popoutPreview.setAttribute('src', value.imageUrl);
    popoutPreview.style.maskImage = `url("${value.popmask.imageUrl}")`;
}

export default class ImageField extends FieldComponent {
    static tagName = 'cm-image-select';
    eventKey = 'change';

    bind() {
        super.bind();
        this.handleEvents('click', {
            clearImage: event => {
                event.stopPropagation();
                this.clear();
                return true;
            },
            selectImage: this.selectImage,
            cropImage: this.cropImage,
            discoverArt: this.discoverArt,
            editPopout: this.editPopout
        });
    }

    static matches(field) {
        return field.type === 'image';
    }

    get value() {
        return super.value;
    }

    set value(newValue) {
        this.model[this.field.id] = newValue;
        changed(this.model, this.field.id);
    }

    connectedCallback() {
        super.connectedCallback();
        this.addEventListener('click', this.onClick);
        this.addEventListener('dragover', event => this.onDragOver(event));
        this.addEventListener('drop', event => this.onDrop(event));
    }

    render() {
        if (!this.field || !this.model) return;
        this.innerHTML = `<label>${this.field.label}</label>\n` + renderImageField();
        this.cropButton.hidden = Boolean(this.field.disableCrop);
        this.popoutButton.hidden = !this.supportsPopout;
        requestAnimationFrame(() => {
            this.showDiscoverActions();
            this.loadValue();
        });
    }

    showDiscoverActions() {
        for (const action of this.discoverActions)
            action.hidden = !this.usesArtLibrary;
    }

    inputValue(value) {
        const fileInput = this.querySelector('input[type="file"]');
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(value);
        fileInput.files = dataTransfer.files;
        fileInput.dispatchEvent(new Event(this.eventKey, { bubbles: true }));
    }

    loadValue() {
        if (!this.value) return;
        const prompt = this.querySelector('.upload-prompt');
        const preview = this.querySelector('.preview');
        const hasImage = Boolean(this.value?.imageUrl);
        preview.hidden = !hasImage;
        prompt.hidden = hasImage;
        if (!hasImage) return;

        const img = preview.querySelector('img.preview-image');
        const cropRegion = preview.querySelector('div.crop-region');
        img.setAttribute('src', this.value.imageUrl);
        updateCropRegion(this.value, img, cropRegion);
        updatePopoutPreview(this.value, preview.querySelector('img.popout-preview'));
    }

    get discoverActions() {
        return this.querySelectorAll('[data-click-action="discoverArt"]');
    }

    get artWorkspace() {
        return document.querySelector('cm-art-workspace');
    }

    get cropButton() {
        return this.querySelector('.crop-btn');
    }

    get popoutButton() {
        return this.querySelector('.popout-btn');
    }

    get supportsPopout() {
        return this.field.role === 'art' && !this.field.disableCrop;
    }

    get aspectRatio() {
        return this.field.disableCrop ? null : this.field.aspectRatio;
    }

    get usesArtLibrary() {
        return this.field.role === 'art'
            && platform.canManageArtLibrary
            && !this.closest('.modal-container');
    }

    createImageValue(file) {
        return ImageFieldValue.fromFile(file, this.aspectRatio);
    }

    async getChangedValue(event) {
        const file = event.target.files?.[0];
        if (!file || !file.type.startsWith('image/'))
            return this.value;
        return this.createImageValue(file);
    }

    selectImage() {
        if (this.usesArtLibrary) return this.chooseArt();
        return this.browseFiles();
    }

    browseFiles() {
        const fileInput = this.querySelector('input[type="file"]');
        fileInput.click();
        return true;
    }

    chooseArt() {
        openModal('cm-art-picker-modal', {
            onChoose: asset => this.useArt(asset),
            onBrowseFiles: () => this.browseFiles()
        });
        return true;
    }

    discoverArt() {
        this.artWorkspace.discover(activeGame.artSearchQuery(this.model));
    }

    async useArt(asset) {
        try {
            const value = await createArtImageValue(asset, this.aspectRatio);
            this.replaceImage(value);
            this.creditArt(value.source);
        } catch (error) {
            toast.warning(L`Could not use ${asset.filename}: ${error.message}`);
        }
    }

    replaceImage(newValue) {
        const oldValue = this.value;
        this.value = newValue;
        emit(this, 'cm-field-changed', { fieldId: this.field.id, oldValue, newValue });
    }

    creditArt(source) {
        for (const change of artCreditChanges(activeGame, this.model, source)) {
            this.model[change.fieldId] = change.newValue;
            changed(this.model, change.fieldId);
            emit(this, 'cm-field-changed', change);
        }
    }

    clear() {
        const oldValue = this.value;
        this.value = new ImageFieldValue();
        emit(this, 'cm-field-changed', {
            fieldId: this.field.id,
            oldValue,
            newValue: this.value
        });
    }

    applyArtEdit({ crop, popmask }) {
        const newValue = this.value.clone();
        newValue.crop = crop;
        if (popmask !== undefined) newValue.popmask = popmask || undefined;
        this.replaceImage(newValue);
    }

    openArtEditor(event, tab) {
        event.stopPropagation();
        openModal('cm-crop-image-modal', {
            value: this.value.clone(),
            aspectRatio: this.field.aspectRatio,
            tab,
            callback: edit => this.applyArtEdit(edit)
        });
        return true;
    }

    cropImage(event) {
        if (this.field.disableCrop) return;
        return this.openArtEditor(event, 'edit');
    }

    editPopout(event) {
        if (!this.supportsPopout) return;
        return this.openArtEditor(event, 'popout');
    }

    canDrop(event) {
        return Array.from(event.dataTransfer.items)
            .some(item => item.kind === 'file' && item.type.startsWith('image'));
    }

    onDragOver(event) {
        event.dataTransfer.dropEffect = this.canDrop(event) ? 'move' : 'none';
        event.preventDefault();
        event.stopPropagation();
    }

    async onDrop(event) {
        event.preventDefault();
        event.stopPropagation();
        const item = Array.from(event.dataTransfer.items).find(item => {
            return item.kind === 'file' && item.type.startsWith('image');
        });
        if (!item) return;
        this.replaceImage(await this.createImageValue(item.getAsFile()));
    }
}

registerField(ImageField);
