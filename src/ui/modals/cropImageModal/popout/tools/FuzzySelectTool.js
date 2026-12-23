import MaskTool from './MaskTool.js';
import {
    selectByColor, selectContiguous
} from '../../../../../domain/graphics/popmask/selectSimilar.js';

const L = localize('popout-editor');

export default class FuzzySelectTool extends MaskTool {
    static id = 'fuzzy-select';
    static icon = 'magic';
    static hotkey = 'w';
    static options = 'select';

    static get label() {
        return L`Fuzzy select (W)`;
    }

    get select() {
        return this.editor.contiguous ? selectContiguous : selectByColor;
    }

    start(point, event) {
        const start = { x: Math.floor(point.x), y: Math.floor(point.y) };
        const { sourcePixels, tolerance } = this.editor;
        const selection = this.select(sourcePixels, start, tolerance);
        this.draft.beginEdit();
        this.draft.applySelection(selection, this.erases(event));
        this.editor.redraw();
    }
}
