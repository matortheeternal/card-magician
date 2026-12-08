import { updateLayout } from '../../layout/workspaceLayout.js';

const L = localize('workspace-layout');
const KEYBOARD_STEP = 5;
const FIT_TOLERANCE = 1;

const keyDirections = { ArrowLeft: -1, ArrowRight: 1 };

export default class PaneResizer extends HTMLElement {
    dragState = null;

    connectedCallback() {
        this.render();
        this.bind();
    }

    get pane() {
        return document.querySelector('cm-display-card');
    }

    get growDirection() {
        const paneBox = this.pane.getBoundingClientRect();
        const ownBox = this.getBoundingClientRect();
        return paneBox.left < ownBox.left ? 1 : -1;
    }

    render() {
        this.setAttribute('role', 'separator');
        this.setAttribute('aria-orientation', 'vertical');
        this.setAttribute('aria-label', L`Resize card preview`);
        this.title = L`Drag to resize the card preview. Double-click to reset.`;
        this.tabIndex = 0;
    }

    bind() {
        this.addEventListener('pointerdown', event => this.startDrag(event));
        this.addEventListener('pointermove', event => this.drag(event));
        this.addEventListener('lostpointercapture', () => this.endDrag());
        this.addEventListener('dblclick', () => updateLayout({ cardZoom: null }));
        this.addEventListener('keydown', event => this.resizeWithKey(event));
    }

    startDrag(event) {
        if (event.button !== 0) return;
        event.preventDefault();
        this.setPointerCapture(event.pointerId);
        this.dragState = {
            startX: event.clientX,
            startZoom: this.pane.zoom,
            direction: this.growDirection
        };
        document.body.classList.add('resizing-pane');
    }

    drag(event) {
        if (!this.dragState) return;
        const { startX, startZoom, direction } = this.dragState;
        const distance = direction * (event.clientX - startX);
        this.resizePane(startZoom + 100 * distance / this.pane.cardWidth);
    }

    endDrag() {
        this.dragState = null;
        document.body.classList.remove('resizing-pane');
    }

    resizeWithKey(event) {
        const keyDirection = keyDirections[event.key];
        if (!keyDirection) return;
        event.preventDefault();
        const step = keyDirection * this.growDirection * KEYBOARD_STEP;
        this.resizePane(this.pane.zoom + step);
    }

    resizePane(zoom) {
        void updateLayout({ cardZoom: zoom });
        const fittedZoom = this.pane.zoom;
        if (fittedZoom >= zoom - FIT_TOLERANCE) return;
        void updateLayout({ cardZoom: fittedZoom });
    }
}

customElements.define('cm-pane-resizer', PaneResizer);
