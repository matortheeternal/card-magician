import Modal from '../Modal.js';
import { closeModal, getActiveModal, registerModal } from '../modalManager.js';
import { registerProgressEndpoint } from '../../systems/progressSystem.js';

const L = localize('progress-modal');

// Exports report progress for every card. Writing each update to the DOM
// repaints the modal for every card, which costs a large share of export time
// (the whole page is composited again), so the bar and operation message are
// redrawn at most this often. Final states are shown at once.
const UPDATE_INTERVAL_MS = 250;

export default class ProgressModal extends Modal {
    static id = 'cm-progress-modal';
    title = 'Progress';
    canClose = false;

    #unregister = null;
    #data = {};
    #statusMessage = '';
    #operationMessage = ' ';
    #cancelling = false;
    #progress = 0;
    #maxProgress = 1;
    #lastUpdate = -Infinity;
    #updateTimer = null;

    connectedCallback() {
        super.connectedCallback();
        this.start = performance.now();
        this.#unregister = registerProgressEndpoint({
            setStatus: value => this.statusMessage = value,
            setOperation: value => this.operationMessage = value,
            setMax: value => this.maxProgress = value,
            setRemaining: value => this.maxProgress = this.#progress + value,
            incrementProgress: (value = 1) => this.progress += value,
            setTitle: value => this.setTitle(value),
            complete: () => this.done(),
            onError: error => this.onError(error),
            cancelled: title => this.cancelled(title)
        });
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this.#unregister?.();
        clearTimeout(this.#updateTimer);
        this.#updateTimer = null;
    }

    get capturesHotkeys() {
        return this.data.capturesHotkeys;
    }

    get onClickHandlers() {
        return {
            ...super.onClickHandlers,
            cancel: () => this.cancel()
        };
    }

    get data() {
        return this.#data;
    }

    set data(newValue) {
        this.#data = newValue;
        this.setTitle(newValue.title);
    }

    get statusMessage() {
        return this.#statusMessage;
    }

    set statusMessage(statusMessage) {
        this.#statusMessage = statusMessage;
        this.#operationMessage = ' ';
        this.querySelector('.status-message').textContent = statusMessage;
        this.flushUpdate();
    }

    get operationMessage() {
        return this.#operationMessage;
    }

    set operationMessage(operationMessage) {
        this.#operationMessage = operationMessage;
        this.scheduleUpdate();
    }

    set maxProgress(maxProgress) {
        this.#maxProgress = Math.max(1, maxProgress);
        if (this.#progress > 0) this.scheduleUpdate();
    }

    get progress() {
        return this.#progress;
    }

    get progressPercent() {
        return 100 * this.#progress / this.#maxProgress;
    }

    get progressBarLabel() {
        return this.progressPercent.toFixed(1) + '%';
    }

    updateBar() {
        const bar = this.querySelector('sl-progress-bar');
        if (!bar) return;
        bar.value = this.progressPercent.toFixed(0);
        bar.textContent = this.progressBarLabel;
    }

    set progress(progress) {
        this.#progress = progress;
        this.scheduleUpdate();
    }

    scheduleUpdate() {
        if (this.#updateTimer) return;
        const wait = this.#lastUpdate + UPDATE_INTERVAL_MS - performance.now();
        if (wait <= 0) return this.flushUpdate();
        this.#updateTimer = setTimeout(() => this.flushUpdate(), wait);
    }

    flushUpdate() {
        clearTimeout(this.#updateTimer);
        this.#updateTimer = null;
        this.#lastUpdate = performance.now();
        const operation = this.querySelector('.operation-message');
        if (operation) operation.textContent = this.#operationMessage;
        this.updateBar();
    }

    get timeElapsed() {
        const diff = performance.now() - this.start;
        return `${(diff / 1000).toFixed(2)}s`;
    }

    setTitle(newTitle) {
        this.title = newTitle;
        const titleDiv = this.querySelector('.modal-title-bar > .title');
        if (titleDiv) titleDiv.textContent = newTitle;
    }

    allowClose() {
        this.canClose = true;
        this.render();
    }

    close() {
        if (!this.canClose) {
            this.cancel();
            return;
        }
        super.close();
    }

    onError(error) {
        this.allowClose();
        this.statusMessage = 'Error';
        this.operationMessage = error.message;
        this.classList.add('error');
    }

    done() {
        this.progress = this.#maxProgress;
        this.statusMessage = 'Done.';
        this.operationMessage = `Completed in ${this.timeElapsed}`;
        this.classList.add('done');
        this.flushUpdate();
        this.allowClose();
        if (this.data?.autoclose) closeModal();
    }

    get cancelButton() {
        return this.querySelector('[data-click-action="cancel"]');
    }

    cancel() {
        if (!this.data.cancelCallback || this.#cancelling || this.canClose) return;
        this.#cancelling = true;
        this.cancelButton.disabled = true;
        log('user').info(`User cancelled ${this.title}`);
        this.setTitle(L`Cancelling...`);
        this.data.cancelCallback();
    }

    cancelled(title) {
        this.setTitle(title);
        this.statusMessage = L`Cancelled.`;
        this.allowClose();
        if (getActiveModal() === this) this.close();
    }

    renderBody() {
        return (
            `<div class="status-message">${this.statusMessage}</div>
             <sl-progress-bar
                value="${this.progressPercent.toFixed(0)}"
             >${this.progressBarLabel}</sl-progress-bar>
             <div class="operation-message">${this.operationMessage}</div>`
        );
    }

    renderActions() {
        return this.canClose ? (
            `<sl-button data-click-action="close">${L`Close`}</sl-button>`
        ) : (
            `<sl-button
                data-click-action="cancel"
                ${this.data?.cancelCallback ? '' : 'disabled'}
             >${L`Cancel`}</sl-button>`
        );
    }
}

registerModal(ProgressModal);
