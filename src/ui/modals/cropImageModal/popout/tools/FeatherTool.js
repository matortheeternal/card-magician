import BrushTool from './BrushTool.js';
import FeatherStroke from '../../../../../domain/graphics/popmask/FeatherStroke.js';

const L = localize('popout-editor');

export default class FeatherTool extends BrushTool {
    static id = 'feather';
    static icon = 'feather';
    static hotkey = 'f';

    static get label() {
        return L`Feather (F)`;
    }

    start(point) {
        const { draft } = this;
        draft.beginEdit();
        this.stroke = new FeatherStroke({
            alpha: draft.alpha,
            width: draft.width,
            height: draft.height,
            size: this.editor.brushSize
        });
        this.last = point;
        this.paint(point);
    }

    end() {
        this.last = null;
        this.stroke = null;
    }

    paint(point) {
        const rect = this.stroke.paint(this.last, point);
        this.draft.putAlpha(this.stroke.result, rect);
        this.last = point;
        this.editor.redraw();
    }
}
