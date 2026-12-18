import {
    chooseRenderWorkerCount, FACES_PER_WORKER, MAX_AUTO_WORKERS
} from './renderWorkerCount.js';

const GB = 1024 ** 3;

function count(options) {
    return chooseRenderWorkerCount({
        setting: 'auto', faces: 1000, cpus: 12, freeMemory: 16 * GB, ...options
    });
}

describe('chooseRenderWorkerCount', () => {
    it('leaves about half the logical processors for the main window and others', () => {
        expect(count({ cpus: 12 })).toBe(5);
        expect(count({ cpus: 8 })).toBe(3);
        expect(count({ cpus: 4 })).toBe(1);
    });

    it('uses no workers on two processors or fewer', () => {
        expect(count({ cpus: 2 })).toBe(0);
        expect(count({ cpus: 1 })).toBe(0);
    });

    it('starts at most a few workers automatically', () => {
        expect(count({ cpus: 64 })).toBe(MAX_AUTO_WORKERS);
    });

    it('starts no more workers than free memory allows', () => {
        expect(count({ freeMemory: 2 * GB })).toBe(1);
        expect(count({ freeMemory: GB / 2 })).toBe(0);
    });

    it('gives each worker enough faces to be worth starting', () => {
        expect(count({ faces: FACES_PER_WORKER - 1 })).toBe(0);
        expect(count({ faces: FACES_PER_WORKER * 2 })).toBe(2);
    });

    it('uses a fixed number when set, but not more than the export needs', () => {
        expect(count({ setting: '8', cpus: 2 })).toBe(8);
        expect(count({ setting: '4', faces: FACES_PER_WORKER * 2 })).toBe(2);
    });

    it('uses no workers when off', () => {
        expect(count({ setting: 'off' })).toBe(0);
    });
});
