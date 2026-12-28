import { maskTools } from './tools/maskTools.js';
import './BrushToolButton.js';
import './FeatherButton.js';

const L = localize('popout-editor');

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
        ...maskTools.map(Tool => Tool.buttonHtml),
        actionButton('refine', 'magic', L`Refine edges (R)`),
        '<cm-feather-button></cm-feather-button>',
        actionButton('undo', 'arrow-counterclockwise', L`Undo (Ctrl+Z)`),
        actionButton('redo', 'arrow-clockwise', L`Redo (Ctrl+Shift+Z)`),
        actionButton('toggleTint', 'eye', L`Toggle highlight (Q)`),
        actionButton('zoomIn', 'zoom-in', L`Zoom in (+)`),
        actionButton('zoomOut', 'zoom-out', L`Zoom out (-)`),
        actionButton('zoomToFit', 'arrows-angle-contract', L`Fit to view (0)`),
        actionButton('clear', 'trash', L`Clear`)
    ].join('');
}
