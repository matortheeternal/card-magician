import { DEFAULT_BRUSH_SIZE, steppedBrushSize } from './brushSizes.js';

export default class BrushCursor {
    size = DEFAULT_BRUSH_SIZE;

    constructor({ viewport, cursor }) {
        this.viewport = viewport;
        this.cursor = cursor;
        this.updateSize();
    }

    moveTo(event, visible) {
        const rect = this.viewport.getBoundingClientRect();
        this.cursor.hidden = !visible;
        this.cursor.style.left = `${event.clientX - rect.left}px`;
        this.cursor.style.top = `${event.clientY - rect.top}px`;
    }

    hide() {
        this.cursor.hidden = true;
    }

    setSize(size) {
        this.size = size;
        this.updateSize();
    }

    resize(direction) {
        this.setSize(steppedBrushSize(this.size, direction));
    }

    updateSize() {
        this.cursor.style.width = `${this.size}px`;
        this.cursor.style.height = `${this.size}px`;
    }
}
