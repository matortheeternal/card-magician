import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';

const CLIENT_DIR = path.join(import.meta.dirname, 'client');
const STATIC_FILES = {
    '/': { file: 'index.html', type: 'text/html; charset=utf-8' },
    '/review.css': { file: 'review.css', type: 'text/css; charset=utf-8' },
    '/api.js': { file: 'api.js', type: 'text/javascript; charset=utf-8' },
    '/queue.js': { file: 'queue.js', type: 'text/javascript; charset=utf-8' },
    '/viewer.js': { file: 'viewer.js', type: 'text/javascript; charset=utf-8' },
    '/app.js': { file: 'app.js', type: 'text/javascript; charset=utf-8' }
};
const MAX_BODY_BYTES = 64 * 1024;

function sendJson(response, status, payload) {
    const body = JSON.stringify(payload);
    response.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
    });
    response.end(body);
}

function sendError(response, status, message) {
    sendJson(response, status, { error: message });
}

async function readJsonBody(request) {
    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) throw new Error('Request body too large');
        chunks.push(chunk);
    }
    if (!chunks.length) return {};
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export default class TemplateReviewServer {
    constructor(store) {
        this.store = store;
        this.server = http.createServer((request, response) => {
            void this.handleRequest(request, response);
        });
        this.routes = {
            'GET /api/items': (req, res) => this.handleList(res),
            'GET /api/image': (req, res, url) => this.handleImage(res, url),
            'POST /api/rescan': (req, res) => this.handleRescan(res),
            'POST /api/approve': (req, res) => this.handleAction(req, res, 'approve'),
            'POST /api/flag': (req, res) => this.handleAction(req, res, 'flag'),
            'POST /api/reset': (req, res) => this.handleAction(req, res, 'reset')
        };
    }

    async listen(port = 0) {
        await new Promise((resolve, reject) => {
            this.server.once('error', reject);
            this.server.listen(port, '127.0.0.1', resolve);
        });
        const address = this.server.address();
        return `http://127.0.0.1:${address.port}`;
    }

    close() {
        return new Promise(resolve => { this.server.close(resolve); });
    }

    async handleRequest(request, response) {
        const url = new URL(request.url, 'http://127.0.0.1');
        const routeKey = `${request.method} ${url.pathname}`;
        const handler = this.routes[routeKey];
        try {
            if (handler) return await handler(request, response, url);
            if (request.method === 'GET' && STATIC_FILES[url.pathname])
                return await this.serveStatic(response, STATIC_FILES[url.pathname]);
            sendError(response, 404, 'Not found');
        } catch (error) {
            sendError(response, 400, error.message);
        }
    }

    async serveStatic(response, asset) {
        const content = await fs.readFile(path.join(CLIENT_DIR, asset.file));
        response.writeHead(200, {
            'Content-Type': asset.type,
            'Cache-Control': 'no-store'
        });
        response.end(content);
    }

    handleList(response) {
        sendJson(response, 200, { items: this.store.list() });
    }

    async handleRescan(response) {
        const items = await this.store.scan();
        sendJson(response, 200, { items });
    }

    async handleImage(response, url) {
        const id = url.searchParams.get('id') ?? '';
        const variant = url.searchParams.get('variant') ?? '';
        const image = await this.store.getImage(id, variant);
        if (!image) return sendError(response, 404, 'Image not found');
        response.writeHead(200, {
            'Content-Type': image.contentType,
            'Cache-Control': 'no-store'
        });
        response.end(image.buffer);
    }

    async handleAction(request, response, action) {
        const { id } = await readJsonBody(request);
        if (!id) return sendError(response, 400, 'Missing item id');
        const item = await this.store[action](id);
        sendJson(response, 200, { item });
    }
}
