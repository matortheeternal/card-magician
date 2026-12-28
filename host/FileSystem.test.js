import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import FileSystem, { renameOrCopy } from './FileSystem.js';

test(
    'relative extension paths use the content root like other relative paths',
    async () => {
        const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'card-magician-paths-'));
        const content = path.join(temp, 'profile');
        const external = path.join(temp, 'external-extensions');
        const files = new FileSystem(content);
        try {
            await fs.mkdir(path.join(content, 'extensions'), { recursive: true });
            await fs.mkdir(external);
            await fs.writeFile(path.join(content, 'extensions/example.txt'), 'content');
            await fs.writeFile(path.join(external, 'example.txt'), 'external');
            assert.equal(await files.readFile('./extensions/example.txt'), 'content');
            assert.equal(
                await files.readFile(path.join(external, 'example.txt')), 'external'
            );
        } finally { await fs.rm(temp, { recursive: true, force: true }); }
    });

test('existence checks distinguish files, folders, and missing paths', async () => {
    const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'card-magician-exists-'));
    const files = new FileSystem(temp);
    try {
        await fs.writeFile(path.join(temp, 'file'), 'contents');
        await fs.mkdir(path.join(temp, 'folder'));
        assert.equal(await files.checkFileExists('file'), true);
        assert.equal(await files.checkFolderExists('folder'), true);
        assert.equal(await files.checkFileExists('folder'), false);
        assert.equal(await files.checkFolderExists('file'), false);
        for (const missing of ['missing', 'missing/child', 'file/child']) {
            assert.equal(await files.checkFileExists(missing), false);
            assert.equal(await files.checkFolderExists(missing), false);
        }
    } finally { await fs.rm(temp, { recursive: true, force: true }); }
});

test('disk usage totals nested files and treats missing paths as empty', async () => {
    const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'card-magician-usage-'));
    const files = new FileSystem(temp);
    try {
        await fs.mkdir(path.join(temp, 'folder/nested'), { recursive: true });
        await fs.writeFile(path.join(temp, 'folder/a.txt'), '1234');
        await fs.writeFile(path.join(temp, 'folder/nested/b.txt'), '123456');
        assert.deepEqual(await files.getDiskUsage('folder'), { size: 10, fileCount: 2 });
        assert.deepEqual(
            await files.getDiskUsage('folder/a.txt'), { size: 4, fileCount: 1 }
        );
        assert.deepEqual(await files.getDiskUsage('missing'), { size: 0, fileCount: 0 });
    } finally { await fs.rm(temp, { recursive: true, force: true }); }
});

test('moving a file creates the destination folder', async () => {
    const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'card-magician-move-'));
    const files = new FileSystem(temp);
    try {
        await fs.writeFile(path.join(temp, 'card.yml'), 'name: Bear');
        await files.moveFile('card.yml', 'project/cards/card.yml');
        const moved = path.join(temp, 'project/cards/card.yml');
        assert.equal(await fs.readFile(moved, 'utf8'), 'name: Bear');
        assert.equal(await files.checkFileExists('card.yml'), false);
    } finally { await fs.rm(temp, { recursive: true, force: true }); }
});

test('moving across devices copies the file and removes the source', async () => {
    const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'card-magician-move-'));
    const crossDevice = () => {
        throw Object.assign(new Error('cross-device link'), { code: 'EXDEV' });
    };
    try {
        const source = path.join(temp, 'art.png');
        const target = path.join(temp, 'library/art.png');
        await fs.writeFile(source, 'pixels');
        await fs.mkdir(path.dirname(target));
        await renameOrCopy(source, target, crossDevice);
        assert.equal(await fs.readFile(target, 'utf8'), 'pixels');
        await assert.rejects(fs.access(source));
    } finally { await fs.rm(temp, { recursive: true, force: true }); }
});
