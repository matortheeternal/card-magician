const MAX_ZOOM = 32;
const WHEEL_ZOOM_SPEED = 0.002;
const PAN_KEY = ' ';
const MIDDLE_BUTTON = 1;

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

export default class ZoomableView {
    zoom = 1;
    x = 0;
    y = 0;
    panStart = null;
    panKeyHeld = false;
    hovering = false;
    pointer = { clientX: 0, clientY: 0 };

    constructor({ viewport, stage, isActive, onChange }) {
        this.viewport = viewport;
        this.stage = stage;
        this.isActive = isActive;
        this.onChange = onChange;
        this.onWheel = this.onWheel.bind(this);
        this.onPointerDown = this.onPointerDown.bind(this);
        this.onPointerMove = this.onPointerMove.bind(this);
        this.onPointerUp = this.onPointerUp.bind(this);
        this.onKeyDown = this.onKeyDown.bind(this);
        this.onKeyUp = this.onKeyUp.bind(this);
        this.releasePanKey = this.releasePanKey.bind(this);
    }

    get isPanning() {
        return Boolean(this.panStart);
    }

    get width() {
        return this.viewport.clientWidth;
    }

    get height() {
        return this.viewport.clientHeight;
    }

    bind() {
        const { viewport } = this;
        viewport.addEventListener('wheel', this.onWheel, { passive: false });
        viewport.addEventListener('pointerdown', this.onPointerDown);
        viewport.addEventListener('pointermove', this.onPointerMove);
        viewport.addEventListener('pointerup', this.onPointerUp);
        viewport.addEventListener('pointerenter', event => this.onPointerEnter(event));
        viewport.addEventListener('pointerleave', () => { this.hovering = false; });
        viewport.addEventListener('mousedown', event => this.preventMiddleClick(event));
        viewport.addEventListener('auxclick', event => this.preventMiddleClick(event));
        viewport.addEventListener('dragstart', event => event.preventDefault());
        window.addEventListener('keydown', this.onKeyDown, true);
        window.addEventListener('keyup', this.onKeyUp, true);
        window.addEventListener('blur', this.releasePanKey);
        this.apply();
    }

    unbind() {
        window.removeEventListener('keydown', this.onKeyDown, true);
        window.removeEventListener('keyup', this.onKeyUp, true);
        window.removeEventListener('blur', this.releasePanKey);
    }

    zoomAt(clientX, clientY, factor) {
        const rect = this.viewport.getBoundingClientRect();
        const pointX = clientX - rect.left;
        const pointY = clientY - rect.top;
        const zoom = clamp(this.zoom * factor, 1, MAX_ZOOM);
        const scale = zoom / this.zoom;
        this.x = pointX - (pointX - this.x) * scale;
        this.y = pointY - (pointY - this.y) * scale;
        this.zoom = zoom;
        this.apply();
    }

    zoomBy(factor) {
        const rect = this.viewport.getBoundingClientRect();
        this.zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, factor);
    }

    reset() {
        this.zoom = 1;
        this.x = 0;
        this.y = 0;
        this.apply();
    }

    panTo(x, y) {
        this.x = x;
        this.y = y;
        this.apply();
    }

    apply() {
        this.x = clamp(this.x, this.width * (1 - this.zoom), 0);
        this.y = clamp(this.y, this.height * (1 - this.zoom), 0);
        const { x, y, zoom } = this;
        this.stage.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`;
        this.stage.style.setProperty('--zoom', this.zoom);
        this.onChange();
    }

    onWheel(event) {
        event.preventDefault();
        const factor = Math.exp(-event.deltaY * WHEEL_ZOOM_SPEED);
        this.zoomAt(event.clientX, event.clientY, factor);
    }

    startPan({ clientX, clientY }) {
        this.panStart = { clientX, clientY, x: this.x, y: this.y };
        this.viewport.dataset.panning = '';
    }

    endPan() {
        this.panStart = null;
        delete this.viewport.dataset.panning;
    }

    onPointerEnter(event) {
        this.hovering = true;
        this.pointer = event;
    }

    onPointerDown(event) {
        if (event.button !== MIDDLE_BUTTON || this.panKeyHeld) return;
        event.preventDefault();
        this.viewport.setPointerCapture(event.pointerId);
        this.startPan(event);
    }

    onPointerMove(event) {
        this.pointer = event;
        if (!this.panStart) return;
        const { clientX, clientY, x, y } = this.panStart;
        this.panTo(x + event.clientX - clientX, y + event.clientY - clientY);
    }

    onPointerUp(event) {
        if (event.button !== MIDDLE_BUTTON || this.panKeyHeld) return;
        this.viewport.releasePointerCapture(event.pointerId);
        this.endPan();
    }

    preventMiddleClick(event) {
        if (event.button === MIDDLE_BUTTON) event.preventDefault();
    }

    claimsPanKey(event) {
        if (event.key !== PAN_KEY) return false;
        return this.panKeyHeld || (this.hovering && this.isActive());
    }

    onKeyDown(event) {
        if (!this.claimsPanKey(event)) return;
        event.preventDefault();
        event.stopPropagation();
        if (this.panKeyHeld) return;
        this.panKeyHeld = true;
        this.startPan(this.pointer);
    }

    onKeyUp(event) {
        if (!this.claimsPanKey(event)) return;
        event.preventDefault();
        event.stopPropagation();
        this.releasePanKey();
    }

    releasePanKey() {
        if (!this.panKeyHeld) return;
        this.panKeyHeld = false;
        this.endPan();
    }
}
