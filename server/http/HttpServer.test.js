import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import ServerApp from '../ServerApp.js';
import HttpServer from './HttpServer.js';

const CLIENT_ID = '0123456789abcdef0123456789abcdef';
let temp;
let projects;
let app;
let server;
let base;
let cookie;

function rpc(operation, args, headers = {}) {
    return fetch(`${base}/api/rpc`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-Card-Magician-Client': CLIENT_ID,
            Origin: base,
            Cookie: cookie,
            ...headers
        },
        body: JSON.stringify({ operation, args })
    });
}

async function rpcValue(operation, ...args) {
    const result = await (await rpc(operation, args)).json();
    if (result.error) throw Object.assign(new Error(result.error.message), result.error);
    return result.value;
}

before(async () => {
    temp = await fs.realpath(
        await fs.mkdtemp(path.join(os.tmpdir(), 'card-magician-server-'))
    );
    projects = path.join(temp, 'projects');
    const web = path.join(temp, 'web');
    await fs.mkdir(path.join(projects, 'set'), { recursive: true });
    await fs.mkdir(web, { recursive: true });
    await fs.writeFile(path.join(web, 'index.html'), '<main></main>');
    await fs.writeFile(path.join(projects, 'set', 'card.yml'), 'name: Bear\n');
    await fs.writeFile(path.join(temp, 'secret.txt'), 'secret');
    app = await ServerApp.create(path.join(temp, 'data'), {
        port: 0, webPath: web, extensionsPath: path.join(temp, 'extensions'),
        roots: [{ name: 'Projects', path: projects }]
    });
    server = new HttpServer(app);
    const { port } = await server.listen(0, '127.0.0.1');
    base = `http://127.0.0.1:${port}`;
});

after(async () => {
    app.sessions.closeAll();
    await server.close();
});

test('serves the public shell but not the API without pairing', async () => {
    assert.equal((await fetch(`${base}/`)).status, 200);
    assert.equal((await fetch(`${base}/api/environment`)).status, 401);
    assert.equal((await rpc('readFile', ['/etc/passwd'])).status, 401);
});

function requestStatus(url, headers) {
    return new Promise((resolve, reject) => {
        http.get(url, { headers }, response => {
            response.resume();
            resolve(response.statusCode);
        }).on('error', reject);
    });
}

test('rejects unknown host names', async () => {
    assert.equal(await requestStatus(`${base}/`, { Host: 'evil.example' }), 403);
});

test('pairs with a single-use code', async () => {
    const { code } = await app.invitations.create();
    const pair = body => fetch(`${base}/api/pair`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: base },
        body: JSON.stringify(body)
    });
    const response = await pair({ code: code.toLowerCase(), name: 'Test phone' });
    assert.equal(response.status, 200);
    const setCookie = response.headers.get('set-cookie');
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Strict/);
    cookie = setCookie.split(';')[0];
    assert.equal((await pair({ code })).status, 403);
});

test('provides the environment to paired devices', async () => {
    const response = await fetch(`${base}/api/environment`, {
        headers: { Cookie: cookie }
    });
    const environment = await response.json();
    assert.equal(environment.paths.data, app.paths.appData);
    assert.equal(environment.capabilities.installLocalPackages, false);
});

test('requires a trusted origin and client identifier for RPC', async () => {
    const crossSite = await rpc('listProjects', [], { Origin: 'https://evil.example' });
    assert.equal(crossSite.status, 403);
    const noClient = await rpc('listProjects', [], { 'X-Card-Magician-Client': '' });
    assert.equal(noClient.status, 400);
});

test('reads and writes files in shared folders', async () => {
    const file = path.join(projects, 'set', 'card.yml');
    assert.equal(await rpcValue('readFile', file), 'name: Bear\n');
    await rpcValue('writeFile', file, 'name: Wolf\n');
    assert.equal(await fs.readFile(file, 'utf8'), 'name: Wolf\n');
});

test('lists and reserves projects in the project folders', async () => {
    await fs.writeFile(path.join(projects, 'set', 'set.cmproj'), '{}');
    const [project] = await rpcValue('listProjects');
    assert.equal(project.name, 'set');
    assert.equal(project.path, path.join(projects, 'set', 'set.cmproj'));
    const reserved = await rpcValue('createProjectPath', 'New Set');
    assert.equal(reserved, path.join(projects, 'New Set', 'New Set.cmproj'));
    await assert.rejects(rpcValue('createProjectPath', 'set'), { code: 'EEXIST' });
});

test('round-trips binary files', async () => {
    const file = path.join(projects, 'set', 'art.bin');
    const bytes = Buffer.from([0, 1, 2, 250, 255]);
    await rpcValue('writeBinaryFile', file, { $binary: bytes.toString('base64') });
    const result = await rpcValue('readBinaryFile', file);
    assert.deepEqual(Buffer.from(result.$binary, 'base64'), bytes);
});

test('denies files outside shared folders and unlisted operations', async () => {
    await assert.rejects(rpcValue('readFile', path.join(temp, 'secret.txt')), {
        code: 'ACCESS_DENIED'
    });
    await assert.rejects(rpcValue('mount', '/leak', temp), { code: 'ACCESS_DENIED' });
    for (const operation of ['openSvgEditor', 'terminateApp', 'clearStoredData', 'open'])
        await assert.rejects(rpcValue(operation), { code: 'ACCESS_DENIED' });
});

test('serves mounted resources only to the device that mounted them', async () => {
    await rpcValue('mount', '/project', path.join(projects, 'set'));
    const response = await fetch(`${base}/project/card.yml`, {
        headers: { Cookie: cookie }
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-security-policy'), 'sandbox');
    assert.equal(await response.text(), 'name: Wolf\n');
    const escape = await fetch(`${base}/project/..%2F..%2Fsecret.txt`, {
        headers: { Cookie: cookie }
    });
    assert.notEqual(escape.status, 200);
    assert.equal((await fetch(`${base}/project/card.yml`)).status, 404);
});

test('stops accepting a revoked device', async () => {
    const [device] = await app.devices.list();
    await app.devices.revoke(device.id);
    assert.equal((await rpc('listProjects', [])).status, 401);
});
