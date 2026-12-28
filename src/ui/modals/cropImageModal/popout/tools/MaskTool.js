export default class MaskTool {
    constructor(editor) {
        this.editor = editor;
    }

    get draft() {
        return this.editor.draft;
    }

    start(point, event) {}

    move(point) {}

    end() {}
}
