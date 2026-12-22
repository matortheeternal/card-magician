import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { hashFile, scanImageFolder } from './imageFolder.js';

async function withFolder(callback) {
    const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'card-magician-art-'));
    try {
        await callback(folder);
    } finally {
        await fs.rm(folder, { recursive: true, force: true });
    }
}

async function writeFiles(folder, files) {
    for (const [name, contents] of Object.entries(files)) {
        const filename = path.join(folder, name);
        await fs.mkdir(path.dirname(filename), { recursive: true });
        await fs.writeFile(filename, contents);
    }
}

test('scanning lists nested images with sizes and skips other files', async () => {
    await withFolder(async folder => {
        await writeFiles(folder, {
            'elf.jpg': 'abc',
            'Forests/Deep/Oak.PNG': 'abcdef',
            'notes.txt': 'not an image',
            '.cache/thumb.webp': 'hidden',
            'Forests/.hidden.png': 'hidden'
        });
        const images = await scanImageFolder(folder);
        const byPath = Object.fromEntries(images.map(image => [image.path, image]));
        assert.deepEqual(Object.keys(byPath).sort(), ['Forests/Deep/Oak.PNG', 'elf.jpg']);
        assert.equal(byPath['elf.jpg'].size, 3);
        assert.equal(typeof byPath['elf.jpg'].modifiedAt, 'number');
    });
});

test('scanning a missing folder rejects', async () => {
    await withFolder(async folder => {
        await assert.rejects(scanImageFolder(path.join(folder, 'missing')), {
            code: 'ENOENT'
        });
    });
});

test('hashing identifies files by content', async () => {
    await withFolder(async folder => {
        await writeFiles(folder, { 'a.png': 'same', 'b.png': 'same', 'c.png': 'other' });
        const [a, b, c] = await Promise.all(['a.png', 'b.png', 'c.png'].map(name => {
            return hashFile(path.join(folder, name));
        }));
        assert.equal(a, b);
        assert.notEqual(a, c);
        assert.match(a, /^[0-9a-f]{64}$/);
    });
});
