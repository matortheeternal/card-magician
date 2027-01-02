const MAX_FONT_SIZE = 19;
const M15_TEMPLATES = new Set(['magic/M15/Main']);
const M15_CARD_WIDTH = 375;
const M15_CARD_PADDING = 15 + 15;
const M15_MODULE_PADDING = 13 + 16;
const M15_TEXT_PADDING = 5 + 3;
const M15_MODULE_HEIGHT = 163;
const M15_FRAME_MODULE_HEIGHTS = { dka: 132 };
const M15_TOP_PADDING = 8;
const M15_BOTTOM_PADDING = 6;
const M15_FRAME_BOTTOM_PADDINGS = { inverted: 10 };

function pixels(value) {
    return parseFloat(value) || 0;
}

class M15TextBox {
    static matches(face) {
        return M15_TEMPLATES.has(face.template);
    }

    constructor(face) {
        this.face = face;
    }

    get width() {
        return M15_CARD_WIDTH - M15_CARD_PADDING - M15_MODULE_PADDING - M15_TEXT_PADDING;
    }

    get height() {
        const { frame, chopTop, chopBottom } = this.face;
        const moduleHeight = M15_FRAME_MODULE_HEIGHTS[frame] ?? M15_MODULE_HEIGHT;
        const bottomPadding = M15_FRAME_BOTTOM_PADDINGS[frame] ?? M15_BOTTOM_PADDING;
        return moduleHeight - M15_TOP_PADDING - bottomPadding
            - pixels(chopTop) - pixels(chopBottom);
    }

    get maxFontSize() {
        return pixels(this.face.maxFontSize) || MAX_FONT_SIZE;
    }

    get supportsFlavor() {
        return true;
    }
}

const TEXT_BOXES = [M15TextBox];

export function findTextBox(face) {
    const TextBox = TEXT_BOXES.find(textBox => textBox.matches(face));
    return TextBox ? new TextBox(face) : null;
}
