import FileWatchSet from '../../host/FileWatchSet.js';

const ABANDON_DELAY = 60 * 1000;

export default class ClientChannel {
    #streams = new Set();
    #timer = null;

    constructor(onClose) {
        this.onClose = onClose;
        this.watches = new FileWatchSet(event => this.send('file-watch', event));
        this.scheduleClose();
    }

    attach(stream) {
        this.#streams.add(stream);
        clearTimeout(this.#timer);
    }

    detach(stream) {
        this.#streams.delete(stream);
        if (!this.#streams.size) this.scheduleClose();
    }

    scheduleClose() {
        clearTimeout(this.#timer);
        this.#timer = setTimeout(() => this.close(), ABANDON_DELAY);
        this.#timer.unref();
    }

    send(type, data) {
        for (const stream of this.#streams) stream.send(type, data);
    }

    close() {
        clearTimeout(this.#timer);
        this.watches.clear();
        for (const stream of this.#streams) stream.end();
        this.#streams.clear();
        this.onClose();
    }
}
