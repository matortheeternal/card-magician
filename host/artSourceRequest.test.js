import assert from 'node:assert/strict';
import { test } from 'node:test';
import http from 'node:http';
import { requestArtSource } from './artSourceRequest.js';

async function withServer(handler, callback) {
    const server = http.createServer(handler);
    await new Promise(resolve => {
        server.listen(0, '127.0.0.1', resolve);
    });
    try {
        await callback(`http://127.0.0.1:${server.address().port}`);
    } finally {
        await new Promise(resolve => {
            server.close(resolve);
        });
    }
}

function readBody(request) {
    return new Promise(resolve => {
        let body = '';
        request.on('data', chunk => body += chunk);
        request.on('end', () => resolve(body));
    });
}

test('art source requests send and receive JSON', async () => {
    await withServer(async (request, response) => {
        const body = await readBody(request);
        response.setHeader('content-type', 'application/json');
        const received = JSON.parse(body);
        response.end(JSON.stringify({ method: request.method, received }));
    }, async origin => {
        const result = await requestArtSource(`${origin}/api/search`, {
            method: 'POST', body: { layers: ['elf'] }
        });
        assert.deepEqual(result, { method: 'POST', received: { layers: ['elf'] } });
    });
});

test('art source requests send files as they are', async () => {
    await withServer(async (request, response) => {
        const body = await readBody(request);
        const type = request.headers['content-type'];
        response.end(JSON.stringify({ body, type }));
    }, async origin => {
        const result = await requestArtSource(`${origin}/api/uploads`, {
            method: 'POST', body: new TextEncoder().encode('pixels').buffer,
            contentType: 'image/png'
        });
        assert.deepEqual(result, { body: 'pixels', type: 'image/png' });
    });
});

test('art source errors carry the status and server message', async () => {
    await withServer((request, response) => {
        response.statusCode = 400;
        response.end(JSON.stringify({ error: 'layers must be an array' }));
    }, async origin => {
        await assert.rejects(requestArtSource(`${origin}/api/search`), {
            code: 'ART_SOURCE_HTTP', status: 400,
            message: 'The art source answered 400: layers must be an array'
        });
    });
});

test('art source requests refuse other protocols', async () => {
    await assert.rejects(requestArtSource('file:///etc/passwd'), /http or https/);
});
