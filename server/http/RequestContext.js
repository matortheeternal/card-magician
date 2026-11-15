import HttpError from './HttpError.js';

export const DEVICE_COOKIE = 'cm_device';
const COOKIE_MAX_AGE = 400 * 24 * 60 * 60;
const COOKIE_SEPARATOR_PATTERN = /;\s*/;

function parseCookies(header = '') {
    const cookies = {};
    for (const part of header.split(COOKIE_SEPARATOR_PATTERN)) {
        const index = part.indexOf('=');
        if (index > 0) cookies[part.slice(0, index)] = part.slice(index + 1);
    }
    return cookies;
}

function decodePathname(pathname) {
    try {
        return decodeURIComponent(pathname);
    } catch {
        throw new HttpError(400, 'Malformed URL');
    }
}

export default class RequestContext {
    device = null;

    constructor(request, response, app) {
        Object.assign(this, { request, response, app });
        this.url = new URL(request.url, 'http://localhost');
        this.pathname = decodePathname(this.url.pathname);
    }

    get method() {
        return this.request.method;
    }

    header(name) {
        return this.request.headers[name.toLowerCase()];
    }

    get deviceToken() {
        return parseCookies(this.header('cookie'))[DEVICE_COOKIE];
    }

    get isSecure() {
        return Boolean(this.request.socket.encrypted)
            || this.header('x-forwarded-proto') === 'https';
    }

    async readJson(limit) {
        const chunks = [];
        let size = 0;
        for await (const chunk of this.request) {
            size += chunk.length;
            if (size > limit) throw new HttpError(413, 'Request too large');
            chunks.push(chunk);
        }
        try {
            return JSON.parse(Buffer.concat(chunks).toString('utf8'));
        } catch {
            throw new HttpError(400, 'Invalid JSON');
        }
    }

    setDeviceCookie(token) {
        const secure = this.isSecure ? '; Secure' : '';
        this.response.setHeader('Set-Cookie', `${DEVICE_COOKIE}=${token}; Path=/; `
            + `HttpOnly; SameSite=Strict; Max-Age=${COOKIE_MAX_AGE}${secure}`);
    }

    sendJson(status, body) {
        const text = JSON.stringify(body);
        this.response.writeHead(status, {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store'
        });
        this.response.end(text);
    }

    sendText(status, text) {
        this.response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
        this.response.end(text);
    }
}
