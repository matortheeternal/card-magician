import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import GitService from './GitService.js';

const AUTHOR = { name: 'Card Tester', email: 'tester@example.com' };

describe('GitService', () => {
    let tempDir;
    let service;

    beforeEach(async () => {
        tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cm-git-'));
        service = new GitService(null);
    });

    afterEach(async () => {
        await fs.rm(tempDir, { recursive: true, force: true });
    });

    it('detects system git availability', async () => {
        const info = await service.checkAvailability();
        assert.equal(info.available, true);
        assert.ok(info.version.toLowerCase().includes('git'));
    });

    it('initializes, summarizes card changes, commits, and reads history', async () => {
        await fs.mkdir(path.join(tempDir, 'cards'), { recursive: true });
        await fs.writeFile(path.join(tempDir, 'Set.cmproj'), 'title: Test\n');
        await fs.writeFile(path.join(tempDir, 'cards', 'Bolt.yml'), 'name: Bolt\n');

        const initial = await service.init(tempDir, { ignoreDist: true, author: AUTHOR });
        assert.equal(initial.isRepo, true);
        assert.equal(initial.changes.length, 0);

        const gitignore = await fs.readFile(path.join(tempDir, '.gitignore'), 'utf8');
        assert.ok(gitignore.includes('dist/'));

        await fs.writeFile(
            path.join(tempDir, 'cards', 'Bolt.yml'),
            'name: Lightning Bolt\n'
        );
        await fs.writeFile(path.join(tempDir, 'cards', 'Recall.yml'), 'name: Recall\n');

        const dirty = await service.getStatus(tempDir);
        assert.equal(dirty.changes.length, 2);
        assert.ok(dirty.summary.includes('Added 1 card'));
        assert.ok(dirty.summary.includes('Edited 1 card'));

        const commit = await service.commit(tempDir, { author: AUTHOR });
        assert.equal(commit.committed, true);

        const history = await service.getHistory(tempDir, 10);
        assert.equal(history.length, 2);
        assert.equal(history[1].message, 'Initial checkpoint');
    });

    it('restores a previous file version from history', async () => {
        await fs.mkdir(path.join(tempDir, 'cards'), { recursive: true });
        const cardPath = path.join(tempDir, 'cards', 'Bolt.yml');
        await fs.writeFile(cardPath, 'name: Original\n');
        await service.init(tempDir, { author: AUTHOR });

        await fs.writeFile(cardPath, 'name: Updated\n');
        await service.commit(tempDir, { message: 'Rename', author: AUTHOR });

        const history = await service.getHistory(tempDir, 5);
        await service.restoreFile(tempDir, history[1].hash, 'cards/Bolt.yml');
        const restored = await fs.readFile(cardPath, 'utf8');
        assert.equal(restored, 'name: Original\n');
    });
});
