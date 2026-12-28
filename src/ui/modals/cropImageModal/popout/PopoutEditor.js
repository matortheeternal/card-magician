import html from './popoutEditor.html.js';
import { findMaskTool, maskTools } from './tools/maskTools.js';
import PopmaskDraft from '../../../../domain/graphics/popmask/PopmaskDraft.js';
import { loadImage } from '../../../../shared/imageUtils.js';
import ZoomableView from './ZoomableView.js';

const TINT_COLOR_PROPERTY = '--ltc-color-danger-500';
const BRUSH_SIZE_STEP = 4;
const ZOOM_STEP = 2;

function isTyping(event) {
    return event.composedPath().some(element => element.matches?.('input, textarea'));
}

export default class PopoutEditor extends HTMLElement {
    draft = null;
    showTint = true;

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
        this.view.addEventListener('pointerdown', this.onPointerDown);
        this.view.addEventListener('pointermove', this.onPointerMove);
        this.view.addEventListener('pointerup', this.onPointerUp);
        this.view.addEventListener('pointerleave', this.onPointerLeave);
        this.brushSizeInput.addEventListener('input', () => {
            this.updateBrushCursorSize();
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
        return Number(this.brushSizeInput.value) * this.maskScale / this.zoomView.zoom;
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
        this.dispatchEvent(new CustomEvent('popout-state-change'));
    }

    layOut() {
        const width = this.displayWidth;
        const height = this.displayHeight;
        this.view.style.width = `${width}px`;
        this.view.style.height = `${height}px`;
        this.image.src = this.sourceImage.src;
        for (const canvas of [this.liftedCanvas, this.tintCanvas]) {
            canvas.width = this.draft.width;
            canvas.height = this.draft.height;
        }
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
        this.dispatchEvent(new CustomEvent('popout-state-change'));
    }

    redraw() {
        if (this.redrawRequest) return;
        this.redrawRequest = requestAnimationFrame(() => {
            this.redrawRequest = null;
            this.drawLifted();
            this.drawTint();
        });
    }

    drawMasked(canvas, drawContent) {
        const ctx = canvas.getContext('2d');
        ctx.globalCompositeOperation = 'copy';
        ctx.drawImage(this.draft.canvas, 0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = 'source-in';
        drawContent(ctx);
        ctx.globalCompositeOperation = 'source-over';
    }

    drawLifted() {
        this.drawMasked(this.liftedCanvas, ctx => {
            ctx.drawImage(this.sourceImage, 0, 0, ctx.canvas.width, ctx.canvas.height);
        });
    }

    drawTint() {
        this.tintCanvas.hidden = !this.showTint;
        const color = getComputedStyle(this).getPropertyValue(TINT_COLOR_PROPERTY);
        this.drawMasked(this.tintCanvas, ctx => {
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        });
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
        this.dispatchEvent(new CustomEvent('popout-state-change'));
    }

    onPointerMove(event) {
        this.moveBrushCursor(event);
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
        this.brushCursor.hidden = true;
    }

    moveBrushCursor(event) {
        const rect = this.view.getBoundingClientRect();
        this.brushCursor.hidden = this.zoomView.isPanning
            || this.tool.constructor.options !== 'brush';
        this.brushCursor.style.left = `${event.clientX - rect.left}px`;
        this.brushCursor.style.top = `${event.clientY - rect.top}px`;
        this.updateBrushCursorSize();
    }

    updateBrushCursorSize() {
        const size = `${this.brushSizeInput.value}px`;
        this.brushCursor.style.width = size;
        this.brushCursor.style.height = size;
    }

    changeMask(edit) {
        if (!this.draft) return;
        this.draft.beginEdit();
        edit(this.draft);
        this.redraw();
        this.dispatchEvent(new CustomEvent('popout-state-change'));
    }

    clear() {
        this.changeMask(draft => draft.clear());
    }

    undo() {
        if (!this.draft?.undo()) return;
        this.redraw();
        this.dispatchEvent(new CustomEvent('popout-state-change'));
    }

    redo() {
        if (!this.draft?.redo()) return;
        this.redraw();
        this.dispatchEvent(new CustomEvent('popout-state-change'));
    }

    toggleTint() {
        this.showTint = !this.showTint;
        this.redraw();
        this.dispatchEvent(new CustomEvent('popout-state-change'));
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

    resizeBrush(direction) {
        const input = this.brushSizeInput;
        const size = Number(input.value) + direction * BRUSH_SIZE_STEP;
        input.value = Math.min(Number(input.max), Math.max(Number(input.min), size));
        this.updateBrushCursorSize();
    }

    get shortcuts() {
        return {
            z: event => (event.shiftKey ? this.redo() : this.undo()),
            y: () => this.redo(),
            q: () => this.toggleTint(),
            '[': () => this.resizeBrush(-1),
            ']': () => this.resizeBrush(1),
            '=': () => this.zoomIn(),
            '+': () => this.zoomIn(),
            '-': () => this.zoomOut(),
            '0': () => this.zoomToFit(),
            ...Object.fromEntries(maskTools.map(Tool => [
                Tool.hotkey, () => this.selectTool(Tool.id)
            ]))
        };
    }

    onKeyDown(event) {
        if (!this.isActive || isTyping(event)) return;
        const usesModifier = event.ctrlKey || event.metaKey;
        const isHistoryKey = ['z', 'y'].includes(event.key.toLowerCase());
        if (usesModifier !== isHistoryKey) return;
        const shortcut = this.shortcuts[event.key.toLowerCase()];
        if (!shortcut) return;
        event.preventDefault();
        shortcut(event);
    }

    async popmaskEdit() {
        if (!this.draft?.changed) return undefined;
        if (this.draft.isEmpty) return null;
        return this.draft.toImageValue();
    }
}

customElements.define('cm-popout-editor', PopoutEditor);
