export default class MaskTool {
    constructor(editor) {
        this.editor = editor;
    }

    get draft() {
        return this.editor.draft;
    }

    erases(event) {
        return event.altKey;
    }

    start(point, event) {}

    move(point) {}

    end() {}
}
