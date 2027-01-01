import MtgrrReadJob from './mtgrr/MtgrrReadJob.js';
import { runMtgrr } from './mtgrr/runMtgrr.js';

export default class CardReaderService {
    #startJob;
    #run;
    #job = null;

    constructor({ startJob = MtgrrReadJob.start, run = runMtgrr } = {}) {
        this.#startJob = startJob;
        this.#run = run;
    }

    version(executable) {
        return this.#run(executable, ['version']);
    }

    downloadModels(executable) {
        return this.#run(executable, ['models', 'download']);
    }

    async start(executable, imagePaths, options) {
        await this.close();
        this.#job = await this.#startJob(executable, imagePaths, options);
    }

    next() {
        if (!this.#job) throw new Error('The card reader is not running.');
        return this.#job.next();
    }

    async close() {
        const job = this.#job;
        this.#job = null;
        await job?.close();
    }
}
