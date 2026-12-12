import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import PathPolicy, { READ, REMOVE, WRITE } from './PathPolicy.js';

async function setup() {
    const temp = await fs.realpath(
        await fs.mkdtemp(path.join(os.tmpdir(), 'card-magician-policy-'))
    );
    const projects = path.join(temp, 'projects');
    const extensions = path.join(temp, 'extensions');
    const outside = path.join(temp, 'outside');
    for (const folder of [projects, extensions, outside])
        await fs.mkdir(folder, { recursive: true });
    const policy = await PathPolicy.create(projects, [
        { path: projects, writable: true },
        { path: extensions, writable: false }
    ]);
    return { temp, projects, extensions, outside, policy };
}

const denied = { code: 'ACCESS_DENIED' };

test('allows reading and writing inside a shared folder', async () => {
    const { projects, policy } = await setup();
    const file = path.join(projects, 'set', 'cards', 'new.yml');
    assert.equal(await policy.authorize(file, WRITE), file);
    assert.equal(await policy.authorize('set/project.cmproj', READ),
        path.join(projects, 'set', 'project.cmproj'));
});

test('rejects paths outside shared folders, including traversal', async () => {
    const { projects, outside, policy } = await setup();
    await assert.rejects(policy.authorize(path.join(outside, 'secret.txt')), denied);
    await assert.rejects(policy.authorize(`${projects}/../outside/secret.txt`), denied);
    await assert.rejects(policy.authorize('/etc/passwd'), denied);
});

test('rejects symlinks that escape a shared folder', async () => {
    const { projects, outside, policy } = await setup();
    await fs.writeFile(path.join(outside, 'secret.txt'), 'secret');
    await fs.symlink(outside, path.join(projects, 'link'), 'junction');
    const linked = path.join(projects, 'link/secret.txt');
    await assert.rejects(policy.authorize(linked), denied);
    await assert.rejects(
        policy.authorize(path.join(projects, 'link/missing/new.txt'), WRITE), denied
    );
});

test('treats read-only roots as read-only', async () => {
    const { extensions, policy } = await setup();
    const file = path.join(extensions, 'games', 'game.json');
    assert.equal(await policy.authorize(file, READ), file);
    await assert.rejects(policy.authorize(file, WRITE), denied);
    await assert.rejects(policy.authorize(file, REMOVE), denied);
});

test('never removes a shared folder itself', async () => {
    const { projects, policy } = await setup();
    await assert.rejects(policy.authorize(projects, REMOVE), denied);
    const child = path.join(projects, 'old');
    assert.equal(await policy.authorize(child, REMOVE), child);
});

test('rejects empty and non-string paths', async () => {
    const { policy } = await setup();
    await assert.rejects(policy.authorize(''), TypeError);
    await assert.rejects(policy.authorize({ path: '/' }), TypeError);
});
