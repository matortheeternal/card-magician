import platform from '../../../shared/platformAdapter.js';

export default class ArtDelivery {
    static recognize() {
        return null;
    }

    constructor({ delivery, library, root, hash }, match) {
        this.delivery = delivery;
        this.library = library;
        this.root = root;
        this.hash = hash;
        this.match = match;
    }

    get credits() {
        return this.delivery.sidecar.credits;
    }

    async discardDownload() {
        await platform.trashItem(this.delivery.imagePath);
        await platform.trashItem(this.delivery.sidecarPath);
    }

    async collect() {
        throw new Error('collect must be implemented');
    }
}
