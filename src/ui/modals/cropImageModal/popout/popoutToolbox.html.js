import { maskTools } from './tools/maskTools.js';

const L = localize('popout-editor');

function toolButton(Tool) {
    return (
        `<sl-tooltip content="${Tool.label}" placement="left">
            <sl-icon-button name="${Tool.icon}" data-tool="${Tool.id}"
                            label="${Tool.label}"></sl-icon-button>
        </sl-tooltip>`
    );
}

function actionButton(action, icon, label) {
    return (
        `<sl-tooltip content="${label}" placement="left">
            <sl-icon-button name="${icon}" data-action="${action}"
                            label="${label}"></sl-icon-button>
        </sl-tooltip>`
    );
}

export default function popoutToolboxHtml() {
    return [
        ...maskTools.map(toolButton),
        actionButton('undo', 'arrow-counterclockwise', L`Undo (Ctrl+Z)`),
        actionButton('redo', 'arrow-clockwise', L`Redo (Ctrl+Shift+Z)`),
        actionButton('toggleTint', 'eye', L`Toggle highlight (Q)`),
        actionButton('invert', 'circle-half', L`Invert`),
        actionButton('clear', 'trash', L`Clear`)
    ].join('');
}
