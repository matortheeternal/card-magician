import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import TemplateReviewStore from './TemplateReviewStore.js';
import TemplateReviewServer from './TemplateReviewServer.js';

async function withTempTemplates(callback) {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'cm-template-review-'));
    try {
        return await callback(root);
    } finally {
        await fs.rm(root, { recursive: true, force: true });
    }
}

async function writeFixtureFile(root, relativePath, content) {
    const filePath = path.join(root, relativePath);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, content);
    return filePath;
}

async function exists(filePath) {
    try {
        await fs.access(filePath);
        return true;
    } catch {
        return false;
    }
}

describe('TemplateReviewStore', () => {
    it('discovers failing and new outputs and filters by template', async () => {
        await withTempTemplates(async root => {
            await writeFixtureFile(
                root, 'magic/M15/Main/.tests/expected/Card A.webp', 'old'
            );
            await writeFixtureFile(
                root, 'magic/M15/Main/.tests/output/Card A.webp', 'new'
            );
            await writeFixtureFile(
                root, 'magic/M15/Main/.tests/output/Card A.diff.png', 'diff'
            );
            await writeFixtureFile(
                root, 'magic/M15/Land/.tests/output/Forest.webp', 'new-land'
            );

            const allStore = new TemplateReviewStore(root);
            const allItems = await allStore.scan();
            assert.equal(allItems.length, 2);
            assert.deepEqual(allItems[0], {
                id: 'magic/M15/Land/Forest',
                templateId: 'magic/M15/Land',
                name: 'Forest',
                kind: 'new',
                status: 'pending',
                hasExpected: false,
                hasDiff: false
            });
            assert.deepEqual(allItems[1], {
                id: 'magic/M15/Main/Card A',
                templateId: 'magic/M15/Main',
                name: 'Card A',
                kind: 'changed',
                status: 'pending',
                hasExpected: true,
                hasDiff: true
            });

            const filteredStore = new TemplateReviewStore(root, 'magic/M15/Main');
            const filtered = await filteredStore.scan();
            assert.equal(filtered.length, 1);
            assert.equal(filtered[0].id, 'magic/M15/Main/Card A');
        });
    });

    it('approves changed outputs and supports undo via reset', async () => {
        await withTempTemplates(async root => {
            const expectedPath = await writeFixtureFile(
                root, 'magic/M15/Main/.tests/expected/Dragon.webp', 'old-bytes'
            );
            const actualPath = await writeFixtureFile(
                root, 'magic/M15/Main/.tests/output/Dragon.webp', 'new-bytes'
            );
            const diffPath = await writeFixtureFile(
                root, 'magic/M15/Main/.tests/output/Dragon.diff.png', 'diff-bytes'
            );

            const store = new TemplateReviewStore(root);
            await store.scan();
            const id = 'magic/M15/Main/Dragon';

            const approved = await store.approve(id);
            assert.equal(approved.status, 'approved');
            assert.equal(await fs.readFile(expectedPath, 'utf8'), 'new-bytes');
            assert.equal(await exists(actualPath), false);
            assert.equal(await exists(diffPath), false);

            const oldPreview = await store.getImage(id, 'expected');
            assert.equal(oldPreview.buffer.toString('utf8'), 'old-bytes');

            const restored = await store.reset(id);
            assert.equal(restored.status, 'pending');
            assert.equal(await fs.readFile(expectedPath, 'utf8'), 'old-bytes');
            assert.equal(await fs.readFile(actualPath, 'utf8'), 'new-bytes');
            assert.equal(await fs.readFile(diffPath, 'utf8'), 'diff-bytes');
        });
    });

    it('removes newly created expected file when undoing a new baseline', async () => {
        await withTempTemplates(async root => {
            const expectedPath = path.join(
                root, 'magic/M15/Token/.tests/expected/Goblin.webp'
            );
            const actualPath = await writeFixtureFile(
                root, 'magic/M15/Token/.tests/output/Goblin.webp', 'goblin-bytes'
            );

            const store = new TemplateReviewStore(root);
            await store.scan();
            const id = 'magic/M15/Token/Goblin';

            await store.approve(id);
            assert.equal(await fs.readFile(expectedPath, 'utf8'), 'goblin-bytes');
            assert.equal(await exists(actualPath), false);

            await store.flag(id);
            assert.equal(await exists(expectedPath), false);
            assert.equal(await fs.readFile(actualPath, 'utf8'), 'goblin-bytes');
        });
    });
});

describe('TemplateReviewServer', () => {
    it('serves items, images, and approval actions over HTTP', async () => {
        await withTempTemplates(async root => {
            const expectedPath = await writeFixtureFile(
                root, 'magic/M15/Split/.tests/expected/Fire + Ice.webp', 'old-split'
            );
            await writeFixtureFile(
                root, 'magic/M15/Split/.tests/output/Fire + Ice.webp', 'new-split'
            );

            const store = new TemplateReviewStore(root);
            await store.scan();
            const server = new TemplateReviewServer(store);
            const baseUrl = await server.listen(0);
            try {
                const listRes = await fetch(`${baseUrl}/api/items`);
                const { items } = await listRes.json();
                assert.equal(items.length, 1);
                const id = items[0].id;

                const params = new URLSearchParams({ id, variant: 'actual' });
                const imgRes = await fetch(`${baseUrl}/api/image?${params}`);
                assert.equal(imgRes.status, 200);
                assert.equal(imgRes.headers.get('content-type'), 'image/webp');
                assert.equal(await imgRes.text(), 'new-split');

                const approveRes = await fetch(`${baseUrl}/api/approve`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id })
                });
                const { item } = await approveRes.json();
                assert.equal(item.status, 'approved');
                assert.equal(await fs.readFile(expectedPath, 'utf8'), 'new-split');
            } finally {
                await server.close();
            }
        });
    });
});
