import BrushTool from './BrushTool.js';

const L = localize('popout-editor');

export default class EraserTool extends BrushTool {
    static id = 'eraser';
    static icon = 'eraser';
    static hotkey = 'e';

    static get label() {
        return L`Eraser (E)`;
    }

    erases(event) {
        return !event.altKey;
    }
}
