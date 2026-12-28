import platform from '../../../shared/platformAdapter.js';
import { artLibrary } from '../../../domain/artLibrary/ArtLibrary.js';
import {
    artCourierPreferences
} from '../../../domain/artLibrary/courier/artCourierPreferences.js';
import {
    collectDeliveries
} from '../../../domain/artLibrary/courier/collectDeliveries.js';
import { listDeliveries } from '../../../domain/artLibrary/courier/courierInbox.js';
import { reportCollected, reportWaiting } from './courierReports.js';

const POLL_INTERVAL_MS = 2000;

export class ArtCourierCollector {
    #timer = null;
    #isRunning = false;
    #waitingNotice = '';

    constructor({ library = artLibrary, preferences = artCourierPreferences } = {}) {
        this.library = library;
        this.preferences = preferences;
    }

    start() {
        this.#timer ??= setInterval(() => void this.tick(), POLL_INTERVAL_MS);
    }

    stop() {
        clearInterval(this.#timer);
        this.#timer = null;
    }

    async tick() {
        if (this.#isRunning) return;
        this.#isRunning = true;
        try {
            await this.collect(window.activeProject);
        } catch (error) {
            log('art-library').warn('Could not collect Art Courier downloads', error);
        } finally {
            this.#isRunning = false;
        }
    }

    async collect(project) {
        await this.preferences.ready();
        if (!this.preferences.isCollecting || !project) return;
        const deliveries = await listDeliveries(this.preferences.folder);
        if (!deliveries.length) return;
        await this.library.open();
        const root = this.destinationFor(project);
        if (!root) return this.#reportWaitingOnce(project, deliveries.length);
        this.#waitingNotice = '';
        reportCollected(await collectDeliveries(deliveries, this.library, root), root);
    }

    destinationFor(project) {
        const root = this.library.primaryRootOf(project);
        return root && !root.isOffline ? root : null;
    }

    #reportWaitingOnce(project, count) {
        const notice = `${project.filePath}:${count}`;
        if (notice === this.#waitingNotice) return;
        this.#waitingNotice = notice;
        reportWaiting(count);
    }
}

export const artCourierCollector = new ArtCourierCollector();

export function startArtCourierCollector() {
    if (!platform.canManageArtLibrary) return;
    artCourierCollector.start();
}
