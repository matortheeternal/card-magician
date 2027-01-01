import assert from 'node:assert/strict';
import test from 'node:test';
import CardReaderService from './CardReaderService.js';

function fakeJobs() {
    const started = [];
    const startJob = async (executable, imagePaths, options) => {
        const records = imagePaths.map(image => ({ image }));
        const job = {
            executable, options, closed: false,
            next: async () => records.shift() ?? null,
            close: async () => { job.closed = true; }
        };
        started.push(job);
        return job;
    };
    return { started, startJob };
}

test('reads each image mtgrr gives a record for, then null', async () => {
    const { started, startJob } = fakeJobs();
    const service = new CardReaderService({ startJob });
    await service.start('/bin/mtgrr', ['/cards/bear.png'], { provider: 'cpu' });
    assert.deepEqual(await service.next(), { image: '/cards/bear.png' });
    assert.equal(await service.next(), null);
    assert.deepEqual(started[0].options, { provider: 'cpu' });
});

test('stops the previous read when started again or closed', async () => {
    const { started, startJob } = fakeJobs();
    const service = new CardReaderService({ startJob });
    await service.start('/bin/mtgrr', ['/cards/bear.png']);
    await service.start('/bin/mtgrr', ['/cards/bear.png']);
    assert.equal(started[0].closed, true);
    await service.close();
    assert.equal(started[1].closed, true);
    assert.throws(() => service.next(), /not running/);
});

test('runs mtgrr version and models download', async () => {
    const calls = [];
    const run = async (executable, args) => {
        calls.push([executable, args]);
        return 'ok';
    };
    const service = new CardReaderService({ run });
    await service.version('/bin/mtgrr');
    await service.downloadModels('/bin/mtgrr');
    assert.deepEqual(calls, [
        ['/bin/mtgrr', ['version']],
        ['/bin/mtgrr', ['models', 'download']]
    ]);
});
