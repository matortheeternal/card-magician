export default class MaskTool {
    static usesBrush = false;

    static get buttonHtml() {
        return (
            `<ltc-tooltip content="${this.label}" placement="left">
                <ltc-button variant="icon" data-tool="${this.id}"
                            aria-label="${this.label}">
                    <ltc-icon name="${this.icon}"></ltc-icon>
                </ltc-button>
            </ltc-tooltip>`
        );
    }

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
