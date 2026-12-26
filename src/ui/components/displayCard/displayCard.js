import ReactiveComponent from '../ReactiveComponent.js';
import html from './displayCard.html.js';
import { onActiveCardChanged } from '../../../domain/projects/projectManager.js';
import { registerAction } from '../../systems/actionSystem.js';
import { exportCardImages } from '../../../domain/export/cardImageExporter.js';
import { popState, registerState } from '../../systems/navigationSystem.js';
import { bindDrawerSwipe } from '../../systems/drawerSwipe.js';
import { registerHotkey } from '../../systems/hotkeyBindings.js';

const L = localize('display-card');

export default class DisplayCard extends ReactiveComponent {
    useFlip = false;
    #supplement = null;
    #supplementTag = null;

    connectedCallback() {
        this.render();
        this.applyTransform();
        this.bind();
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this.resizeObserver.disconnect();
        this.unbindSwipe?.();
        this.flipHotkey.remove();
    }

    get viewport() {
        return this.querySelector('.card-viewport');
    }

    get canvas() {
        return this.querySelector('.card-canvas');
    }

    get buttons() {
        return this.querySelector('.buttons-container');
    }

    get flipButton() {
        return this.querySelector('ltc-button[data-click-action="flip"]');
    }

    get rotateButton() {
        return this.querySelector('ltc-button[data-click-action="rotate"]');
    }

    applyTransform() {
        const scaleFactor = this.viewport.offsetWidth / this.canvas.offsetWidth;
        this.canvas.style.transform = `scale(${scaleFactor})`;
    }

    get cardWidth() {
        return this.canvas.offsetWidth;
    }

    get zoom() {
        return 100 * this.viewport.offsetWidth / this.cardWidth;
    }

    bind() {
        this.resizeObserver = new ResizeObserver(() => {
            cancelAnimationFrame(this.raf);
            this.raf = requestAnimationFrame(() => this.applyTransform());
        });
        this.handleEvents('click', {
            flip: this.flipCard,
            rotate: this.rotateCard
        });
        this.resizeObserver.observe(this.viewport);
        registerAction('export-card-image', () => this.exportCardImage());
        onActiveCardChanged((card) => {
            this.useFlip = Boolean(card?.front && card?.back);
            this.useRotate = Boolean(card?.front?.canRotate);
            this.buttons.hidden = !(this.useFlip || this.useRotate);
            this.flipButton.hidden = !this.useFlip;
            this.rotateButton.hidden = !this.useRotate;
            this.querySelector('cm-card').card = card;
            this.syncSupplement(card);
            return this.querySelector('cm-card-properties').setCard(card);
        });
        this.flipHotkey = registerHotkey(
            'cards', 'flip-card-preview', () => L`Flip card preview`, 'Ctrl+\\',
            () => this.flipCard()
        );
        registerState('preview-card', {
            onEnter: () => this.classList.add('open'),
            onExit: () => this.classList.remove('open'),
        });
        this.unbindSwipe = bindDrawerSwipe(this, {
            direction: 'left',
            onClose: () => popState()
        });
    }

    flipCard() {
        const cardElement = this.querySelector('cm-card');
        cardElement.flip();
        const cardIsFlipped = cardElement.classList.contains('flipped');
        const cardForm = document.querySelector('cm-card-form');
        const activeFaceId = cardForm.activeFaceId;
        const displayFaceId = cardIsFlipped ? 'back' : 'front';
        if (activeFaceId === displayFaceId) return;
        cardForm.toggleFace(activeFaceId === 'front' ? 'back' : 'front');
    }

    rotateCard() {
        this.querySelector('cm-card').rotate();
    }

    syncSupplement(card) {
        const tag = window.activeGame?.cardDisplayComponent ?? null;
        if (tag !== this.#supplementTag) this.mountSupplement(tag);
        if (this.#supplement) this.#supplement.card = card;
    }

    mountSupplement(tag) {
        this.#supplement?.remove();
        this.#supplement = null;
        this.#supplementTag = tag;
        if (!tag) return;
        this.#supplement = document.createElement(tag);
        this.#supplement.setAttribute('data-card-display-supplement', '');
        this.appendChild(this.#supplement);
    }

    render() {
        this.innerHTML = html;
        this.#supplement = null;
        this.#supplementTag = null;
    }

    exportCardImage() {
        if (!window.selectedProjectCard) return;
        return exportCardImages(window.selectedProjectCard);
    }
}

customElements.define('cm-display-card', DisplayCard);
