const L = localize('dialogs');

/**
 * @typedef {object} DialogOptions
 * @property {string} [title] - Dialog heading.
 * @property {string} confirmLabel - Label for the primary action.
 * @property {string} [cancelLabel] - Label for the cancel action.
 * @property {string} [defaultValue] - Initial prompt value.
 */

/**
 * @typedef {undefined | boolean | string | null} DialogResult
 */

export default class Dialog {
    confirmed = false;

    /**
     * @param {string} message - Plain text message or prompt label.
     * @param {Partial<DialogOptions>} [options={}] - Overrides for dialog defaults.
     */
    constructor(message, options = {}) {
        this.message = message;
        this.options = { ...this.defaultOptions, ...options };
    }

    /**
     * @returns {DialogOptions} Default labels and settings for this dialog type.
     */
    get defaultOptions() {
        return { confirmLabel: L`OK` };
    }

    /**
     * @returns {DialogResult} Dismissal value, specialized by subclasses.
     */
    get result() {
        return undefined;
    }

    /**
     * @returns {HTMLElement} Control that receives focus when the dialog opens.
     */
    get autofocusTarget() {
        return this.acceptButton;
    }

    /**
     * @returns {HTMLDivElement} Message content rendered as plain text.
     */
    createMessage() {
        const content = document.createElement('div');
        content.className = 'dialog-message';
        content.textContent = this.message;
        return content;
    }

    /**
     * @returns {HTMLElement} Main dialog content, specialized by subclasses.
     */
    createContent() {
        return this.createMessage();
    }

    /**
     * @param {string} label - Visible button text.
     * @param {(event: MouseEvent) => void} onClick - Action invoked on click.
     * @param {string} [color='default'] - Button color.
     * @returns {HTMLElement} Footer action button.
     */
    createButton(label, onClick, color = 'default') {
        const button = document.createElement('ltc-button');
        button.dataset.slot = 'footer';
        button.textContent = label;
        button.color = color;
        button.addEventListener('click', onClick);
        return button;
    }

    /**
     * @returns {HTMLElement[]} Footer buttons in display order.
     */
    createActions() {
        this.acceptButton = this.createButton(
            this.options.confirmLabel, () => this.accept(), 'primary'
        );
        return [this.acceptButton];
    }

    /**
     * @returns {void} Records acceptance and starts closing the dialog.
     */
    accept() {
        this.confirmed = true;
        this.element.hide();
    }

    /**
     * @returns {void} Creates the dialog, content, actions, and event bindings.
     */
    render() {
        this.element = document.createElement('ltc-dialog');
        this.element.className = 'service-dialog';
        this.element.label = this.options.title;
        this.element.append(this.createContent(), ...this.createActions());
        this.autofocusTarget.setAttribute('autofocus', '');
    }

    /**
     * @returns {Promise<void>} Resolves after this dialog finishes hiding.
     */
    waitForClose() {
        return new Promise(resolve => {
            this.element.addEventListener('ltc-after-hide', event => {
                if (event.target !== this.element) return;
                resolve();
            });
        });
    }

    /**
     * @returns {Promise<DialogResult>} Dismissal result after closing.
     */
    async show() {
        this.render();
        const closed = this.waitForClose();
        document.body.append(this.element);
        try {
            await this.element.show();
            this.autofocusTarget.focus();
            await closed;
            return this.result;
        } finally {
            this.element.remove();
        }
    }
}
