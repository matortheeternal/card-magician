import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { shareFile } from './sharedFiles.js';
import { writeFile } from './atomicFile.js';

const ART = 'library art bytes';
const ART_HASH = createHash('sha256').update(ART).digest('hex');

async function withFiles(fn) {
    const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'card-magician-share-'));
    try {
        const source = path.join(temp, 'library', 'art.png');
        await fs.mkdir(path.dirname(source));
        await fs.writeFile(source, ART);
        const target = path.join(temp, 'project', 'cards', 'Card.png');
        await fn({ temp, source, target });
    } finally { await fs.rm(temp, { recursive: true, force: true }); }
}

async function storageId(file) {
    const { dev, ino } = await fs.stat(file);
    return `${dev}:${ino}`;
}

test('a shared file has the library contents', () => withFiles(async files => {
    const { source, target } = files;
    assert.ok(['clone', 'link'].includes(await shareFile(source, target, ART_HASH)));
    assert.equal(await fs.readFile(target, 'utf8'), ART);
    assert.deepEqual(await fs.readdir(path.dirname(target)), ['Card.png']);
}));

test('sharing replaces an existing copy', () => withFiles(async ({ source, target }) => {
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, ART);
    assert.ok(['clone', 'link'].includes(await shareFile(source, target, ART_HASH)));
    assert.equal(await fs.readFile(target, 'utf8'), ART);
}));

test('a file shared twice reports that it already is', () => withFiles(async files => {
    const first = await shareFile(files.source, files.target, ART_HASH);
    if (first !== 'link') return;
    assert.equal(await storageId(files.target), await storageId(files.source));
    assert.equal(await shareFile(files.source, files.target, ART_HASH), 'already');
}));

test('writing either path later leaves the other alone', () => withFiles(async files => {
    await shareFile(files.source, files.target, ART_HASH);
    await writeFile(files.target, 'edited card art');
    assert.equal(await fs.readFile(files.source, 'utf8'), ART);
    await writeFile(files.source, 'converted library art');
    assert.equal(await fs.readFile(files.target, 'utf8'), 'edited card art');
}));

test('nothing is shared when the library file changed', () => withFiles(async files => {
    await fs.writeFile(files.source, 'different bytes');
    assert.equal(await shareFile(files.source, files.target, ART_HASH), null);
    await assert.rejects(fs.stat(files.target), { code: 'ENOENT' });
}));

test('a file is never shared with itself', () => withFiles(async ({ source }) => {
    assert.equal(await shareFile(source, source, ART_HASH), null);
    assert.equal(await fs.readFile(source, 'utf8'), ART);
}));
