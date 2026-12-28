const SIZE_STEP = 4;

export default class BrushCursor {
    constructor({ viewport, cursor, sizeInput }) {
        this.viewport = viewport;
        this.cursor = cursor;
        this.sizeInput = sizeInput;
        this.sizeInput.addEventListener('input', () => this.updateSize());
    }

    get size() {
        return Number(this.sizeInput.value);
    }

    moveTo(event, visible) {
        const rect = this.viewport.getBoundingClientRect();
        this.cursor.hidden = !visible;
        this.cursor.style.left = `${event.clientX - rect.left}px`;
        this.cursor.style.top = `${event.clientY - rect.top}px`;
        this.updateSize();
    }

    hide() {
        this.cursor.hidden = true;
    }

    resize(direction) {
        const { min, max } = this.sizeInput;
        const size = this.size + direction * SIZE_STEP;
        this.sizeInput.value = Math.min(Number(max), Math.max(Number(min), size));
        this.updateSize();
    }

    updateSize() {
        this.cursor.style.width = `${this.size}px`;
        this.cursor.style.height = `${this.size}px`;
    }
}
