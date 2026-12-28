const CLOSE_DELAY = 150;

export default class FlyoutButton extends HTMLElement {
    closeTimer = null;

    connectedCallback() {
        this.render();
        this.bind();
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

    get anchor() {
        return this.querySelector('[data-slot="anchor"]');
    }

    get optionButtons() {
        return this.querySelectorAll('[data-option]');
    }

    set disabled(disabled) {
        this.anchor.disabled = disabled;
        if (disabled) this.close();
    }

    set selectedOption(value) {
        for (const button of this.optionButtons)
            button.ariaPressed = String(Number(button.dataset.option) === value);
    }

    open() {
        clearTimeout(this.closeTimer);
        if (this.anchor.disabled) return;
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
        const button = event.target.closest('[data-option]');
        if (!button) return;
        this.close();
        this.choose(Number(button.dataset.option));
    }

    choose(value) {}
}
