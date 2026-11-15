import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { isInside } from '../../host/isInside.js';
import HttpError from './HttpError.js';

const contentTypes = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webmanifest': 'application/manifest+json; charset=utf-8',
    '.map': 'application/json; charset=utf-8',
    '.yml': 'text/yaml; charset=utf-8',
    '.yaml': 'text/yaml; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.otf': 'font/otf'
};

export async function resolveInside(base, urlPath) {
    const resource = urlPath === '/' || urlPath === '' ? '/index.html' : urlPath;
    const target = path.resolve(base, `.${resource}`);
    if (!isInside(base, target)) return null;
    const [realBase, realTarget] = await Promise.all([
        fs.realpath(base), fs.realpath(target)
    ]);
    return isInside(realBase, realTarget) ? realTarget : null;
}

export async function sendFile(context, filename, headers = {}) {
    const stats = await fs.stat(filename);
    if (!stats.isFile()) throw new HttpError(404, 'Not found');
    const type = contentTypes[path.extname(filename).toLowerCase()]
        ?? 'application/octet-stream';
    context.response.writeHead(200, {
        'Content-Type': type, 'Content-Length': stats.size, ...headers
    });
    if (context.method === 'HEAD') return context.response.end();
    await pipeline(createReadStream(filename), context.response);
}
