export default class WindowCloseGuard {
    #callback = null;
    #released = false;

    install(callback) {
        this.#callback = callback;
        window.addEventListener('beforeunload', event => this.onBeforeUnload(event));
    }

    onBeforeUnload(event) {
        if (this.#released || !this.#callback?.()) return;
        event.preventDefault();
    }

    release() {
        this.#released = true;
    }
}
