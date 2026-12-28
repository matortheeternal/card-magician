import brushToolButtonHtml from './brushToolButton.html.js';

const CLOSE_DELAY = 150;

export default class BrushToolButton extends HTMLElement {
    closeTimer = null;

    connectedCallback() {
        this.render();
        this.bind();
    }

    render() {
        this.innerHTML = brushToolButtonHtml({
            tool: this.getAttribute('tool'),
            icon: this.getAttribute('icon'),
            label: this.getAttribute('label')
        });
    }

    bind() {
        this.addEventListener('pointerenter', () => this.open());
        this.addEventListener('pointerleave', () => this.scheduleClose());
        this.addEventListener('focusin', () => this.open());
        this.addEventListener('focusout', () => this.scheduleClose());
        this.addEventListener('click', event => this.onClick(event));
    }

    get popup() {
        return this.querySelector('ltc-popup');
    }

    get sizeButtons() {
        return this.querySelectorAll('[data-size]');
    }

    set selectedSize(size) {
        for (const button of this.sizeButtons)
            button.ariaPressed = String(Number(button.dataset.size) === size);
    }

    open() {
        clearTimeout(this.closeTimer);
        this.popup.active = true;
    }

    close() {
        clearTimeout(this.closeTimer);
        this.popup.active = false;
    }

    scheduleClose() {
        clearTimeout(this.closeTimer);
        this.closeTimer = setTimeout(() => this.close(), CLOSE_DELAY);
    }

    onClick(event) {
        const button = event.target.closest('[data-size]');
        if (!button) return;
        this.close();
        this.dispatchEvent(new CustomEvent('brush-size-select', {
            bubbles: true,
            detail: { tool: this.getAttribute('tool'), size: Number(button.dataset.size) }
        }));
    }
}

customElements.define('cm-brush-tool-button', BrushToolButton);
