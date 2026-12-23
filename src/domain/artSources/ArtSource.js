import platform from '../../shared/platformAdapter.js';

export default class ArtSource {
    static id = 'art-source';

    constructor({ endpoint, request = (url, options) => {
        return platform.requestArtSource(url, options);
    } }) {
        this.endpoint = endpoint;
        this.sendRequest = request;
    }

    url(path) {
        return new URL(path, this.endpoint).href;
    }

    request(path, options) {
        return this.sendRequest(this.url(path), options);
    }

    async search() {
        throw new Error(`${this.constructor.name} does not implement search`);
    }

    async suggest() {
        throw new Error(`${this.constructor.name} does not implement suggest`);
    }

    async describe() {
        throw new Error(`${this.constructor.name} does not implement describe`);
    }

    async uploadImage() {
        throw new Error(`${this.constructor.name} does not implement uploadImage`);
    }

    async uploadImageUrl() {
        throw new Error(`${this.constructor.name} does not implement uploadImageUrl`);
    }

    async match() {
        throw new Error(`${this.constructor.name} does not implement match`);
    }

    async status() {
        throw new Error(`${this.constructor.name} does not implement status`);
    }
}
