export default class FileWatchChannel {
    #listeners = new Set();
    #source = null;

    constructor(url) {
        this.url = url;
    }

    open() {
        if (this.#source) return;
        this.#source = new EventSource(this.url, { withCredentials: true });
        this.#source.addEventListener('file-watch', event => {
            this.dispatch(JSON.parse(event.data));
        });
    }

    dispatch(data) {
        for (const listener of this.#listeners) listener(data);
    }

    subscribe(callback) {
        this.open();
        this.#listeners.add(callback);
        return () => this.#listeners.delete(callback);
    }
}
