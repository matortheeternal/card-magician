const MOUNT_URL_PATTERN = /^\/[a-zA-Z0-9_-]+$/;

export default class DeviceMounts {
    #mounts = new Map();

    mount(url, target) {
        if (!MOUNT_URL_PATTERN.test(url)) throw new Error('Invalid mount URL');
        this.#mounts.set(url, target);
    }

    unmount(url) {
        this.#mounts.delete(url);
    }

    list() {
        return Object.fromEntries(this.#mounts);
    }

    match(pathname) {
        const url = [...this.#mounts.keys()].sort((a, b) => b.length - a.length)
            .find(key => pathname === key || pathname.startsWith(`${key}/`));
        if (!url) return null;
        return { base: this.#mounts.get(url), relative: pathname.slice(url.length) };
    }
}
