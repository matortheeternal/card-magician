import Modal from '../Modal.js';
import { closeModal, getActiveModal, registerModal } from '../modalManager.js';
import { registerProgressEndpoint } from '../../systems/progressSystem.js';

const L = localize('progress-modal');

// Exports report progress for every card. Writing each update to the DOM
// repaints the modal for every card, which costs a large share of export time
// (the whole page is composited again), so the bar and operation message are
// redrawn at most this often. Final states are shown at once.
const UPDATE_INTERVAL_MS = 250;

// The time left is estimated from the progress made over this long. Exports
// progress in bursts (a sheet of cards is laid out, then each card is saved),
// so it spans a few of them; it is also short enough to follow changes in
// speed, such as when render windows join an export.
const RATE_WINDOW_MS = 15000;
// How long progress is measured before any estimate is shown
const MIN_RATE_SPAN_MS = 1500;
// The first steps of an export are the slowest (images load into the cache,
// render windows start), so no estimate is shown before this share is done.
const MIN_ESTIMATE_PROGRESS = 0.1;

/**
 * Describes how long is left, rounded so it doesn't flicker as it updates.
 *
 * @param {number} seconds
 * @returns {string}
 */
export function formatTimeLeft(seconds) {
    if (seconds < 5) return L`A few seconds left`;
    if (seconds < 20) return L`About ${Math.ceil(seconds)} s left`;
    if (seconds < 90) return L`About ${Math.ceil(seconds / 5) * 5} s left`;
    return L`About ${Math.round(seconds / 60)} min left`;
}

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
    #samples = [];
    #finished = false;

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
        const blank = !this.#operationMessage.trim();
        this.#operationMessage = operationMessage;
        // The first message of a step is shown at once: the step's work may
        // keep the main thread too busy for a scheduled update to run soon.
        if (!blank) {
            this.scheduleUpdate();
            return;
        }
        this.flushUpdate();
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
        const bar = this.querySelector('ltc-progress-bar');
        if (!bar) return;
        bar.value = this.progressPercent.toFixed(0);
        bar.textContent = this.progressBarLabel;
    }

    set progress(progress) {
        this.#progress = progress;
        this.sampleProgress();
        this.scheduleUpdate();
    }

    sampleProgress() {
        const now = performance.now();
        this.#samples.push({ time: now, progress: this.#progress });
        while (this.#samples.length > 2 && now - this.#samples[1].time > RATE_WINDOW_MS)
            this.#samples.shift();
    }

    get timeLeft() {
        if (this.#finished || this.#samples.length < 2) return '';
        const first = this.#samples[0];
        const last = this.#samples.at(-1);
        const span = last.time - first.time;
        const made = last.progress - first.progress;
        const remaining = this.#maxProgress - this.#progress;
        if (span < MIN_RATE_SPAN_MS || made <= 0 || remaining <= 0) return '';
        if (this.#progress < this.#maxProgress * MIN_ESTIMATE_PROGRESS) return '';
        return formatTimeLeft(remaining * span / made / 1000);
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
        const timeLeft = this.querySelector('.time-left');
        if (timeLeft) timeLeft.textContent = this.timeLeft;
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
        this.#finished = true;
        this.allowClose();
        this.statusMessage = 'Error';
        this.operationMessage = error.message;
        this.classList.add('error');
    }

    done() {
        this.#finished = true;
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
        this.#finished = true;
        this.setTitle(title);
        this.statusMessage = L`Cancelled.`;
        this.allowClose();
        if (getActiveModal() === this) this.close();
    }

    renderBody() {
        return (
            `<div class="status-message">${this.statusMessage}</div>
             <ltc-progress-bar
                value="${this.progressPercent.toFixed(0)}"
             >${this.progressBarLabel}</ltc-progress-bar>
             <div class="progress-details">
                 <span class="operation-message">${this.operationMessage}</span>
                 <span class="time-left">${this.timeLeft}</span>
             </div>`
        );
    }

    renderActions() {
        return this.canClose ? (
            `<ltc-button data-click-action="close">${L`Close`}</ltc-button>`
        ) : (
            `<ltc-button
                data-click-action="cancel"
                ${this.data?.cancelCallback ? '' : 'disabled'}
             >${L`Cancel`}</ltc-button>`
        );
    }
}

registerModal(ProgressModal);
