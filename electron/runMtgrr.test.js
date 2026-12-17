import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expandHome, resolveMtgrrPaths, runMtgrr } from './runMtgrr.js';

async function createFakeMtgrr(root, scriptBody) {
    const binDir = path.join(root, '.venv', 'bin');
    const pipeDir = path.join(root, 'pipeline');
    await fs.mkdir(binDir, { recursive: true });
    await fs.mkdir(pipeDir, { recursive: true });
    const python = path.join(binDir, 'python');
    const script = path.join(pipeDir, 'read.py');
    await fs.writeFile(python, `#!/usr/bin/env node\n${scriptBody}`, { mode: 0o755 });
    await fs.writeFile(script, '# stub\n');
    return { python, script };
}

test('expandHome expands leading tilde to home directory', () => {
    assert.equal(expandHome('~/git/mtgrr'), path.join(os.homedir(), 'git/mtgrr'));
    assert.equal(expandHome('~'), os.homedir());
    assert.equal(expandHome('/opt/mtgrr'), '/opt/mtgrr');
});

test('resolveMtgrrPaths reports missing folder, python, or script plainly', async () => {
    const missing = path.join(os.tmpdir(), `mtgrr-missing-${Date.now()}`);
    await assert.rejects(resolveMtgrrPaths(''), /not configured/);
    await assert.rejects(resolveMtgrrPaths(missing), /MTGRR folder not found/);

    const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'mtgrr-check-'));
    try {
        await assert.rejects(resolveMtgrrPaths(folder), /Python executable not found/);
        await fs.mkdir(path.join(folder, '.venv', 'bin'), { recursive: true });
        await fs.writeFile(path.join(folder, '.venv', 'bin', 'python'), '');
        await assert.rejects(resolveMtgrrPaths(folder), /reader script not found/);
    } finally {
        await fs.rm(folder, { recursive: true, force: true });
    }
});

test('runMtgrr streams progress, reads jsonl output, and cleans up temp file', {
    skip: process.platform === 'win32'
}, async () => {
    const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'mtgrr-ok-'));
    try {
        await createFakeMtgrr(folder, `
const fs = require('node:fs');
const args = process.argv.slice(2);
const outIndex = args.indexOf('--out');
const outFile = args[outIndex + 1];
const images = args.slice(1, outIndex);
process.stderr.write(JSON.stringify({ done: 1, total: images.length }) + '\\n');
process.stderr.write('loading models...\\n');
process.stderr.write(
    JSON.stringify({ done: images.length, total: images.length }) + '\\n'
);
const lines = images.map(img => JSON.stringify({ image: img, outFile }));
fs.writeFileSync(outFile, lines.join('\\n') + '\\n');
`);
        const updates = [];
        const jsonl = await runMtgrr(
            folder, ['/img/a.jpg', '/img/b.png'], progress => updates.push(progress)
        );
        assert.deepEqual(updates, [
            { done: 1, total: 2 },
            { done: 2, total: 2 }
        ]);
        const rows = jsonl.trim().split('\n').map(line => JSON.parse(line));
        assert.equal(rows.length, 2);
        assert.equal(rows[0].image, '/img/a.jpg');
        assert.equal(rows[1].image, '/img/b.png');
        const seenOutFile = rows[0].outFile;
        await assert.rejects(fs.stat(seenOutFile), { code: 'ENOENT' });
    } finally {
        await fs.rm(folder, { recursive: true, force: true });
    }
});

test('runMtgrr includes stderr tail on nonzero exit', {
    skip: process.platform === 'win32'
}, async () => {
    const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'mtgrr-fail-'));
    try {
        await createFakeMtgrr(folder, `
process.stderr.write('RuntimeError: CUDA out of memory\\n');
process.exit(1);
`);
        await assert.rejects(
            runMtgrr(folder, ['/img/a.jpg']),
            /MTGRR failed \(exit code 1\):\nRuntimeError: CUDA out of memory/
        );
    } finally {
        await fs.rm(folder, { recursive: true, force: true });
    }
});
