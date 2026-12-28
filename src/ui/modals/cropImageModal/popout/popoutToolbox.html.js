import { maskTools } from './tools/maskTools.js';

const L = localize('popout-editor');

function toolButton(Tool) {
    return (
        `<ltc-tooltip content="${Tool.label}" placement="left">
            <ltc-button variant="icon" data-tool="${Tool.id}" aria-label="${Tool.label}">
                <ltc-icon name="${Tool.icon}"></ltc-icon>
            </ltc-button>
        </ltc-tooltip>`
    );
}

function actionButton(action, icon, label) {
    return (
        `<ltc-tooltip content="${label}" placement="left">
            <ltc-button variant="icon" data-action="${action}" aria-label="${label}">
                <ltc-icon name="${icon}"></ltc-icon>
            </ltc-button>
        </ltc-tooltip>`
    );
}

export default function popoutToolboxHtml() {
    return [
        ...maskTools.map(toolButton),
        actionButton('refine', 'magic', L`Refine edges (R)`),
        actionButton('undo', 'arrow-counterclockwise', L`Undo (Ctrl+Z)`),
        actionButton('redo', 'arrow-clockwise', L`Redo (Ctrl+Shift+Z)`),
        actionButton('toggleTint', 'eye', L`Toggle highlight (Q)`),
        actionButton('zoomIn', 'zoom-in', L`Zoom in (+)`),
        actionButton('zoomOut', 'zoom-out', L`Zoom out (-)`),
        actionButton('zoomToFit', 'arrows-angle-contract', L`Fit to view (0)`),
        actionButton('clear', 'trash', L`Clear`)
    ].join('');
}
