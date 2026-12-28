import MaskTool from './MaskTool.js';

const L = localize('popout-editor');

export default class BrushTool extends MaskTool {
    static id = 'brush';
    static icon = 'brush';
    static hotkey = 'b';
    static usesBrush = true;
    static erases = false;

    static get label() {
        return L`Brush (B)`;
    }

    static get buttonHtml() {
        return (
            `<cm-brush-tool-button tool="${this.id}" icon="${this.icon}"
                                   label="${this.label}"></cm-brush-tool-button>`
        );
    }

    start(point) {
        this.draft.beginEdit();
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
        const { brushSize } = this.editor;
        this.draft.stroke(this.last, point, brushSize, this.constructor.erases);
        this.last = point;
        this.editor.redraw();
    }
}
