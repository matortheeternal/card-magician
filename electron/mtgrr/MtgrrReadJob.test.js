import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import fs from 'node:fs/promises';
import { PassThrough } from 'node:stream';
import test from 'node:test';
import MtgrrReadJob from './MtgrrReadJob.js';

function fakeMtgrr(writeOutput) {
    const runs = [];
    const run = (command, args) => {
        const child = new EventEmitter();
        child.stdout = new PassThrough();
        child.stderr = new PassThrough();
        child.exitCode = null;
        child.kill = () => { child.killed = true; };
        runs.push({ command, args, child });
        setImmediate(() => writeOutput(child, args));
        return child;
    };
    return { runs, run };
}

function finish(child, code) {
    child.stdout.end();
    child.exitCode = code;
    setImmediate(() => child.emit('close', code));
}

test('gives each record with its art as PNG bytes, then null', async () => {
    const { runs, run } = fakeMtgrr(async (child, args) => {
        const art = args[args.indexOf('--art') + 1];
        await fs.mkdir(art, { recursive: true });
        await fs.writeFile(`${art}/bear.artImage.png`, 'png');
        const entry = { slot: 'artImage', file: `${art}/bear.artImage.png` };
        const bear = { image: '/cards/bear.png', art: [entry] };
        const unread = { image: '/cards/x.png', error: 'no name' };
        child.stdout.write(`${JSON.stringify(bear)}\n${JSON.stringify(unread)}\n`);
        finish(child, 1);
    });
    const images = ['/cards/bear.png', '/cards/x.png'];
    const job = await MtgrrReadJob.start('/bin/mtgrr', images, { provider: 'cpu' }, run);
    const list = runs[0].args[runs[0].args.indexOf('--list') + 1];
    assert.equal(await fs.readFile(list, 'utf8'), '/cards/bear.png\n/cards/x.png');
    assert.deepEqual(runs[0].args.slice(-2), ['--provider', 'cpu']);
    const bear = await job.next();
    assert.equal(Buffer.from(bear.art[0].png).toString(), 'png');
    assert.equal('file' in bear.art[0], false);
    assert.equal((await job.next()).error, 'no name');
    assert.equal(await job.next(), null);
    await job.close();
    await assert.rejects(fs.access(list));
});

test('fails with what mtgrr printed when it fails', async () => {
    const { run } = fakeMtgrr(child => {
        child.stderr.write('mtgrr: Unknown provider tpu\n');
        finish(child, 2);
    });
    const job = await MtgrrReadJob.start('/bin/mtgrr', ['/cards/bear.png'], {}, run);
    await assert.rejects(job.next(), /Unknown provider tpu/);
    await job.close();
});

test('fails when mtgrr stops before reading every image', async () => {
    const { run } = fakeMtgrr(child => {
        child.stderr.write('mtgrr: Could not download the models: 404\n');
        finish(child, 1);
    });
    const job = await MtgrrReadJob.start('/bin/mtgrr', ['/cards/bear.png'], {}, run);
    await assert.rejects(job.next(), /Could not download the models/);
    await job.close();
});

test('needs an absolute path to mtgrr', async () => {
    await assert.rejects(MtgrrReadJob.start('mtgrr', []), /Locate the mtgrr executable/);
});
