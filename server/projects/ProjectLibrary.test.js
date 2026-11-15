import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import ProjectLibrary, { toSafeProjectName } from './ProjectLibrary.js';

let temp;
let library;

async function createFile(...parts) {
    const filename = path.join(temp, ...parts);
    await fs.mkdir(path.dirname(filename), { recursive: true });
    await fs.writeFile(filename, '{}');
    return filename;
}

before(async () => {
    temp = await fs.realpath(
        await fs.mkdtemp(path.join(os.tmpdir(), 'card-magician-projects-'))
    );
    await createFile('Alpha', 'Alpha.cmproj');
    await createFile('group', 'Beta', 'Beta.cmproj');
    await createFile('a', 'b', 'c', 'Deep.cmproj');
    await createFile('.hidden', 'Hidden.cmproj');
    await createFile('node_modules', 'pkg', 'Dependency.cmproj');
    await createFile('Alpha', 'notes.txt');
    library = new ProjectLibrary([{ name: 'Projects', path: temp }]);
});

after(() => fs.rm(temp, { recursive: true, force: true }));

test('discovers projects within the scan depth', async () => {
    const projects = await library.list();
    const names = projects.map(project => project.name).sort();
    assert.deepEqual(names, ['Alpha', 'Beta']);
    const beta = projects.find(project => project.name === 'Beta');
    assert.equal(beta.folder, 'Projects');
    assert.equal(beta.location, path.join('group', 'Beta'));
    assert.equal(typeof beta.modifiedAt, 'number');
});

test('ignores missing project folders', async () => {
    const missing = new ProjectLibrary([{ name: 'Gone', path: path.join(temp, 'gone') }]);
    assert.deepEqual(await missing.list(), []);
});

test('reserves a project path in the first project folder', async () => {
    const reserved = await library.createPath('  New: Set  ');
    assert.equal(reserved, path.join(temp, 'New Set', 'New Set.cmproj'));
});

test('rejects names that are empty, taken, or lack a folder', async () => {
    await assert.rejects(library.createPath('...'), { code: 'INVALID_NAME' });
    await assert.rejects(library.createPath('Alpha'), { code: 'EEXIST' });
    await assert.rejects(new ProjectLibrary([]).createPath('Set'), {
        code: 'NO_PROJECT_FOLDER'
    });
});

test('sanitizes project names', () => {
    assert.equal(toSafeProjectName('a/b\\c?.'), 'abc');
    assert.equal(toSafeProjectName('x'.repeat(200)).length, 100);
});
