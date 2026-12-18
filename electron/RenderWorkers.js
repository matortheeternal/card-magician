import { BrowserWindow } from 'electron';

// Workers are kept for a while after their last job, so exporting again soon
// after doesn't pay for starting them again.
const IDLE_TIMEOUT_MS = 60_000;

function toError(failure) {
    const error = new Error(failure?.message ?? 'Render job failed');
    if (failure?.stack) error.stack = failure.stack;
    return error;
}

/**
 * Hidden windows that render export jobs for the main window, each in a
 * renderer process of its own. The main window chooses the slot each job runs
 * in, and runs at most one job per slot at a time. Jobs and their results pass
 * through the main process; the workers never talk to the main window directly.
 */
export default class RenderWorkers {
    #slots = new Map();
    #workersByContents = new Map();
    #jobs = new Map();
    #nextJobId = 1;
    #idleTimer = null;

    constructor({ owner, url, webPreferences }) {
        Object.assign(this, { owner, url, webPreferences });
        owner.on('closed', () => this.close());
    }

    isWorker(webContents) {
        return this.#workersByContents.has(webContents.id);
    }

    async run(slot, job) {
        clearTimeout(this.#idleTimer);
        const worker = this.#slots.get(slot) ?? this.#create(slot);
        try {
            await worker.ready;
            return await new Promise((resolve, reject) => {
                const id = this.#nextJobId++;
                this.#jobs.set(id, { resolve, reject, worker });
                worker.window.webContents.send('card-magician:render-job', { id, job });
            });
        } finally {
            this.#scheduleIdleClose();
        }
    }

    ready(webContents) {
        this.#workersByContents.get(webContents.id)?.markReady();
    }

    progress(webContents, id, value) {
        const job = this.#jobFrom(webContents, id);
        if (!job || this.owner.isDestroyed()) return;
        const slot = job.worker.slot;
        this.owner.webContents.send('card-magician:render-progress', { slot, value });
    }

    finish(webContents, id, outcome) {
        const job = this.#jobFrom(webContents, id);
        if (!job) return;
        this.#jobs.delete(id);
        if (outcome?.error) {
            job.reject(toError(outcome.error));
            return;
        }
        job.resolve(outcome?.value);
    }

    close() {
        clearTimeout(this.#idleTimer);
        const error = new Error('Render workers were closed');
        for (const worker of [...this.#slots.values()]) this.#discard(worker, error);
    }

    #jobFrom(webContents, id) {
        const job = this.#jobs.get(id);
        if (job?.worker.contentsId !== webContents.id) return null;
        return job;
    }

    #scheduleIdleClose() {
        clearTimeout(this.#idleTimer);
        if (this.#jobs.size > 0) return;
        this.#idleTimer = setTimeout(() => this.close(), IDLE_TIMEOUT_MS);
        this.#idleTimer.unref?.();
    }

    #create(slot) {
        const window = new BrowserWindow({
            show: false,
            width: 1280, height: 800,
            webPreferences: { ...this.webPreferences, backgroundThrottling: false }
        });
        const worker = { slot, window, contentsId: window.webContents.id };
        worker.ready = new Promise((resolve, reject) => {
            worker.markReady = resolve;
            worker.fail = reject;
        });
        worker.ready.catch(() => {});
        this.#slots.set(slot, worker);
        this.#workersByContents.set(worker.contentsId, worker);
        this.#watch(worker);
        window.loadURL(this.url).catch(error => this.#discard(worker, error));
        return worker;
    }

    #watch(worker) {
        const { webContents } = worker.window;
        webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
        webContents.on('will-navigate', event => event.preventDefault());
        webContents.on('render-process-gone', (_event, details) => {
            const reason = new Error(`A render worker exited (${details.reason})`);
            this.#discard(worker, reason);
        });
        webContents.on('console-message', event => {
            if (event.level === 'error') console.error('Render worker:', event.message);
        });
        worker.window.on('closed', () => {
            this.#discard(worker, new Error('A render worker was closed'));
        });
    }

    #discard(worker, error) {
        if (this.#slots.get(worker.slot) === worker) this.#slots.delete(worker.slot);
        this.#workersByContents.delete(worker.contentsId);
        worker.fail(error);
        for (const [id, job] of this.#jobs) {
            if (job.worker !== worker) continue;
            this.#jobs.delete(id);
            job.reject(error);
        }
        if (!worker.window.isDestroyed()) worker.window.destroy();
    }
}
