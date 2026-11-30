import ReactiveComponent from '../ReactiveComponent.js';
import html from './displayCard.html.js';
import { onActiveCardChanged } from '../../../domain/projects/projectManager.js';
import { registerAction } from '../../systems/actionSystem.js';
import { exportCardImages } from '../../../domain/export/cardImageExporter.js';
import { toggleDisplay } from '../../../shared/htmlUtils.js';
import { registerState } from '../../systems/navigationSystem.js';
import { registerHotkey } from '../../systems/hotkeyBindings.js';

const L = localize('display-card');

export default class DisplayCard extends ReactiveComponent {
    useFlip = false;

    connectedCallback() {
        this.render();
        this.applyTransform();
        this.bind();
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this.resizeObserver.disconnect();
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
        return this.querySelector('sl-button[data-click-action="flip"]');
    }

    get rotateButton() {
        return this.querySelector('sl-button[data-click-action="rotate"]');
    }

    applyTransform() {
        const scaleFactor = Math.min(1, this.viewport.offsetWidth / 375);
        this.canvas.style.transform = `scale(${scaleFactor})`;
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
            toggleDisplay(this.useFlip || this.useRotate, this.buttons);
            toggleDisplay(this.useFlip, this.flipButton);
            toggleDisplay(this.useRotate, this.rotateButton);
            this.querySelector('cm-card').card = card;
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

    render() {
        this.innerHTML = html;
    }

    exportCardImage() {
        if (!window.selectedProjectCard) return;
        return exportCardImages(window.selectedProjectCard);
    }
}

customElements.define('cm-display-card', DisplayCard);
