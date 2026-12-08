import assert from 'node:assert/strict';
import http from 'node:http';
import { test } from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import RemoteServer from './RemoteServer.js';

async function createTempEnv() {
    const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'card-magician-remote-'));
    const data = path.join(temp, 'data');
    const projects = path.join(temp, 'projects');
    const extensions = path.join(temp, 'extensions');
    const web = path.join(temp, 'web');
    await Promise.all([
        fs.mkdir(data, { recursive: true }),
        fs.mkdir(projects, { recursive: true }),
        fs.mkdir(extensions, { recursive: true }),
        fs.mkdir(web, { recursive: true })
    ]);
    await fs.writeFile(path.join(web, 'index.html'), '<!doctype html><title>Web</title>');
    return {
        temp,
        web,
        environment: { paths: { data, projects, extensions } }
    };
}

test('persists configuration updates and rejects invalid ports', async () => {
    const { temp, web, environment } = await createTempEnv();
    try {
        const server = new RemoteServer(environment, { webPath: web });
        const initial = await server.getStatus();
        assert.equal(initial.running, false);
        assert.equal(initial.config.port, 8787);

        const updated = await server.updateConfig({
            port: 9090,
            publicUrl: 'https://cards.example.ts.net',
            tailscaleEnabled: true,
            tailscalePath: '/usr/bin/tailscale'
        });
        assert.equal(updated.port, 9090);
        assert.equal(updated.publicUrl, 'https://cards.example.ts.net');
        assert.equal(updated.tailscaleEnabled, true);
        assert.equal(updated.tailscalePath, '/usr/bin/tailscale');

        await assert.rejects(() => server.updateConfig({ port: 0 }), /Port must be/);
        await assert.rejects(() => server.updateConfig({ port: 70000 }), /Port must be/);
    } finally {
        await fs.rm(temp, { recursive: true, force: true });
    }
});

test('starts, generates a pairing URL, and stops cleanly', async () => {
    const { temp, web, environment } = await createTempEnv();
    const server = new RemoteServer(environment, { webPath: web });
    try {
        await assert.rejects(() => server.createPairingCode(), /Start the server/);
        await server.updateConfig({ port: 18787 });
        const started = await server.start();
        assert.equal(started.running, true);
        assert.equal(started.url, 'http://localhost:18787');

        const pairing = await server.createPairingCode();
        assert.ok(pairing.code);
        assert.ok(pairing.url.startsWith('http://localhost:18787/pair#code='));

        const stopped = await server.stop();
        assert.equal(stopped.running, false);
        assert.equal(stopped.url, '');
    } finally {
        await server.stop();
        await fs.rm(temp, { recursive: true, force: true });
    }
});

test('publishes and unpublishes Tailscale Serve when enabled', async () => {
    const { temp, web, environment } = await createTempEnv();
    const calls = [];
    const tailscale = {
        getHostname: async executable => {
            calls.push(['hostname', executable]);
            return 'my-box.tail1234.ts.net';
        },
        publish: async (executable, port) => {
            calls.push(['publish', executable, port]);
        },
        unpublish: async executable => {
            calls.push(['unpublish', executable]);
        }
    };
    const server = new RemoteServer(environment, { webPath: web, tailscale });
    try {
        await server.updateConfig({
            port: 18788,
            tailscaleEnabled: true,
            tailscalePath: '/usr/bin/tailscale'
        });
        const started = await server.start();
        assert.equal(started.running, true);
        assert.equal(started.tailscaleActive, true);
        assert.equal(started.url, 'https://my-box.tail1234.ts.net');

        const pairing = await server.createPairingCode();
        assert.ok(pairing.url.startsWith('https://my-box.tail1234.ts.net/pair#code='));

        await server.stop();
        assert.deepEqual(calls, [
            ['hostname', '/usr/bin/tailscale'],
            ['publish', '/usr/bin/tailscale', 18788],
            ['unpublish', '/usr/bin/tailscale']
        ]);
    } finally {
        await server.stop();
        await fs.rm(temp, { recursive: true, force: true });
    }
});

test('falls back to an available port when the configured port is in use', async () => {
    const { temp, web, environment } = await createTempEnv();
    const blocker = http.createServer();
    await new Promise(resolve => { blocker.listen(0, '127.0.0.1', resolve); });
    const occupiedPort = blocker.address().port;
    const server = new RemoteServer(environment, { webPath: web });
    try {
        await server.updateConfig({ port: occupiedPort });
        const started = await server.start();
        assert.equal(started.running, true);
        assert.notEqual(started.url, `http://localhost:${occupiedPort}`);
        assert.match(started.url, /^http:\/\/localhost:\d+$/);
    } finally {
        await server.stop();
        await new Promise(resolve => { blocker.close(resolve); });
        await fs.rm(temp, { recursive: true, force: true });
    }
});

test('rejects start when the web build is missing', async () => {
    const { temp, environment } = await createTempEnv();
    const server = new RemoteServer(environment, {
        webPath: path.join(temp, 'missing-web')
    });
    try {
        await assert.rejects(() => server.start(), /Web build not found/);
    } finally {
        await fs.rm(temp, { recursive: true, force: true });
    }
});
