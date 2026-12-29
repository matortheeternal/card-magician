import platform from '../../../shared/platformAdapter.js';
import { artLibrary } from '../ArtLibrary.js';

const POLL_INTERVAL_MS = 2000;
const UNAVAILABLE = 'unavailable';

async function listingOf(folder) {
    try {
        return JSON.stringify(await platform.scanImageFolder(folder));
    } catch {
        return UNAVAILABLE;
    }
}

export class InboxWatcher {
    #timer = null;
    #listing = null;

    constructor(library = artLibrary) {
        this.library = library;
    }

    start() {
        this.#timer ??= setInterval(() => void this.tick(), POLL_INTERVAL_MS);
    }

    stop() {
        clearInterval(this.#timer);
        this.#timer = null;
    }

    async tick() {
        const { inbox } = this.library;
        if (!inbox) return;
        const listing = await listingOf(inbox.path);
        if (listing === this.#listing) return;
        this.#listing = listing;
        try {
            await this.library.scan(inbox);
        } catch (error) {
            log('art-library').warn('Could not scan the Art Courier inbox', error);
        }
    }
}

export const inboxWatcher = new InboxWatcher();

export function startInboxWatcher() {
    if (!platform.canManageArtLibrary) return;
    inboxWatcher.start();
}
