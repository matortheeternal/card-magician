import html from './popoutEditor.html.js';
import { findMaskTool, maskTools } from './tools/maskTools.js';
import { findShortcut } from './popoutShortcuts.js';
import PopmaskDraft from '../../../../domain/graphics/popmask/PopmaskDraft.js';
import { loadImage } from '../../../../shared/imageUtils.js';
import ZoomableView from './ZoomableView.js';
import MaskPreview from './MaskPreview.js';
import BrushCursor from './BrushCursor.js';

const ZOOM_STEP = 2;

export default class PopoutEditor extends HTMLElement {
    draft = null;

    constructor() {
        super();
        this.onPointerDown = this.onPointerDown.bind(this);
        this.onPointerMove = this.onPointerMove.bind(this);
        this.onPointerUp = this.onPointerUp.bind(this);
        this.onPointerLeave = this.onPointerLeave.bind(this);
        this.onKeyDown = this.onKeyDown.bind(this);
    }

    connectedCallback() {
        this.render();
        this.bind();
        this.selectTool(maskTools[0].id);
        this.load();
    }

    disconnectedCallback() {
        document.removeEventListener('keydown', this.onKeyDown);
        this.zoomView.unbind();
    }

    render() {
        this.innerHTML = html;
    }

    bind() {
        this.modal = this.closest('cm-crop-image-modal');
        this.zoomView = new ZoomableView({
            viewport: this.view,
            stage: this.stage,
            isActive: () => this.isActive,
            onChange: () => this.onZoomChange()
        });
        this.zoomView.bind();
        this.preview = new MaskPreview({
            liftedCanvas: this.liftedCanvas,
            tintCanvas: this.tintCanvas,
            colorSource: this
        });
        this.view.addEventListener('pointerdown', this.onPointerDown);
        this.view.addEventListener('pointermove', this.onPointerMove);
        this.view.addEventListener('pointerup', this.onPointerUp);
        this.view.addEventListener('pointerleave', this.onPointerLeave);
        this.brush = new BrushCursor({
            viewport: this.view,
            cursor: this.brushCursor,
            sizeInput: this.brushSizeInput
        });
        const tabs = this.modal.querySelector('ltc-tabs');
        tabs.addEventListener('ltc-selection-change', () => {
            this.updateArtWindow();
        });
        document.addEventListener('keydown', this.onKeyDown);
    }

    get view() {
        return this.querySelector('.popout-view');
    }

    get stage() {
        return this.querySelector('.popout-stage');
    }

    get image() {
        return this.querySelector('.popout-stage img');
    }

    get zoomLevel() {
        return this.querySelector('.zoom-level');
    }

    get artWindow() {
        return this.querySelector('.art-window');
    }

    get liftedCanvas() {
        return this.querySelector('canvas.lifted');
    }

    get tintCanvas() {
        return this.querySelector('canvas.tint');
    }

    get brushCursor() {
        return this.querySelector('.brush-cursor');
    }

    get brushSizeInput() {
        return this.querySelector('.brush-size');
    }

    get displayWidth() {
        return this.modal.value.width;
    }

    get displayHeight() {
        return this.modal.value.height;
    }

    get maskScale() {
        return this.draft.width / this.displayWidth;
    }

    get brushSize() {
        return this.brush.size * this.maskScale / this.zoomView.zoom;
    }

    get screenPixelsPerImagePixel() {
        return this.displayWidth * this.zoomView.zoom / this.modal.realWidth;
    }

    get canUndo() {
        return Boolean(this.draft?.history.canUndo);
    }

    get canRedo() {
        return Boolean(this.draft?.history.canRedo);
    }

    get isActive() {
        return this.checkVisibility();
    }

    async load() {
        const { imageUrl, popmask } = this.modal.value;
        this.sourceImage = await loadImage(imageUrl);
        this.draft = await PopmaskDraft.create(
            this.modal.realWidth, this.modal.realHeight, popmask?.imageUrl
        );
        this.layOut();
        this.redraw();
        this.notifyStateChange();
    }

    layOut() {
        const width = this.displayWidth;
        const height = this.displayHeight;
        this.view.style.width = `${width}px`;
        this.view.style.height = `${height}px`;
        this.image.src = this.sourceImage.src;
        this.preview.resize(this.draft.width, this.draft.height);
        this.updateArtWindow();
        this.zoomView.reset();
    }

    updateArtWindow() {
        const { xOffset, yOffset, width, height } = this.modal.value.crop;
        Object.assign(this.artWindow.style, {
            left: `${xOffset}px`,
            top: `${yOffset}px`,
            width: `${width}px`,
            height: `${height}px`
        });
    }

    selectTool(id) {
        const Tool = findMaskTool(id);
        if (!Tool) return;
        this.tool = new Tool(this);
        this.toolId = id;
        for (const option of this.querySelectorAll('[data-options]'))
            option.hidden = option.dataset.options !== Tool.options;
        this.notifyStateChange();
    }

    get showTint() {
        return this.preview.showTint;
    }

    redraw() {
        this.preview.redraw(this.draft.canvas, this.sourceImage);
    }

    maskPoint(event) {
        const rect = this.stage.getBoundingClientRect();
        return {
            x: (event.clientX - rect.left) / rect.width * this.draft.width,
            y: (event.clientY - rect.top) / rect.height * this.draft.height
        };
    }

    onPointerDown(event) {
        if (!this.draft || this.zoomView.isPanning || event.button !== 0) return;
        event.preventDefault();
        this.view.setPointerCapture(event.pointerId);
        this.drawing = true;
        this.tool.start(this.maskPoint(event), event);
        this.notifyStateChange();
    }

    get showsBrush() {
        return !this.zoomView.isPanning && this.tool.constructor.options === 'brush';
    }

    onPointerMove(event) {
        this.brush.moveTo(event, this.showsBrush);
        if (!this.drawing) return;
        this.tool.move(this.maskPoint(event), event);
    }

    onPointerUp(event) {
        if (!this.drawing) return;
        this.view.releasePointerCapture(event.pointerId);
        this.drawing = false;
        this.tool.end();
    }

    onPointerLeave() {
        this.brush.hide();
    }

    changeMask(edit) {
        if (!this.draft) return;
        this.draft.beginEdit();
        edit(this.draft);
        this.redraw();
        this.notifyStateChange();
    }

    clear() {
        this.changeMask(draft => draft.clear());
    }

    undo() {
        if (!this.draft?.undo()) return;
        this.redraw();
        this.notifyStateChange();
    }

    redo() {
        if (!this.draft?.redo()) return;
        this.redraw();
        this.notifyStateChange();
    }

    toggleTint() {
        this.preview.toggleTint();
        this.redraw();
        this.notifyStateChange();
    }

    zoomIn() {
        this.zoomView.zoomBy(ZOOM_STEP);
    }

    zoomOut() {
        this.zoomView.zoomBy(1 / ZOOM_STEP);
    }

    zoomToFit() {
        this.zoomView.reset();
    }

    onZoomChange() {
        this.zoomLevel.textContent = `${Math.round(this.zoomView.zoom * 100)}%`;
        this.stage.classList.toggle('pixelated', this.isPixelated);
    }

    get isPixelated() {
        return this.screenPixelsPerImagePixel > 1;
    }

    onKeyDown(event) {
        if (!this.isActive) return;
        const shortcut = findShortcut(this, event);
        if (!shortcut) return;
        event.preventDefault();
        shortcut(event);
    }

    notifyStateChange() {
        this.dispatchEvent(new CustomEvent('popout-state-change'));
    }

    async popmaskEdit() {
        if (!this.draft?.changed) return undefined;
        if (this.draft.isEmpty) return null;
        return this.draft.toImageValue();
    }
}

customElements.define('cm-popout-editor', PopoutEditor);
