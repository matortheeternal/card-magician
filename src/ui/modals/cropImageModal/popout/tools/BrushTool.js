import MaskTool from './MaskTool.js';

const L = localize('popout-editor');

export default class BrushTool extends MaskTool {
    static id = 'brush';
    static icon = 'brush';
    static hotkey = 'b';
    static options = 'brush';

    static get label() {
        return L`Brush (B)`;
    }

    start(point, event) {
        this.draft.beginEdit();
        this.erase = this.erases(event);
        this.last = point;
        this.paint(point);
    }

    move(point) {
        if (!this.last) return;
        this.paint(point);
    }

    end() {
        this.last = null;
    }

    paint(point) {
        this.draft.stroke(this.last, point, this.editor.brushSize, this.erase);
        this.last = point;
        this.editor.redraw();
    }
}
