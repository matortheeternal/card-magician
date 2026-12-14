import crypto from 'node:crypto';
import http from 'node:http';

const AUTHORIZE_URL = 'https://app.netlify.com/authorize';
const TOKEN_URL = 'https://api.netlify.com/oauth/token';
const USER_URL = 'https://api.netlify.com/api/v1/user';
const DEFAULT_CLIENT_ID = process.env.CARD_MAGICIAN_NETLIFY_CLIENT_ID || '';
const CALLBACK_TIMEOUT_MS = 180000;

function base64Url(buffer) {
    return buffer.toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/g, '');
}

function createPkcePair() {
    const verifier = base64Url(crypto.randomBytes(32));
    const digest = crypto.createHash('sha256').update(verifier).digest();
    return { verifier, challenge: base64Url(digest) };
}

function callbackHtml(success, message) {
    const title = success ? 'Connected to Netlify' : 'Netlify Connection Failed';
    return `<!doctype html><html><body style="font-family:system-ui;padding:2rem">
        <h2>${title}</h2><p>${message}</p><p>You may close this window.</p>
    </body></html>`;
}

function parseCallbackRequest(req, expectedState) {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname !== '/callback') return null;
    const error = url.searchParams.get('error');
    const state = url.searchParams.get('state');
    const code = url.searchParams.get('code');
    const valid = Boolean(!error && code && state === expectedState);
    const reason = error || 'Invalid state';
    return { valid, code, reason };
}

function writeCallbackResponse(res, parsed) {
    const body = callbackHtml(
        parsed.valid,
        parsed.valid ? 'Returning to Card Magician.' : parsed.reason
    );
    res.writeHead(
        parsed.valid ? 200 : 400,
        { 'Content-Type': 'text/html; charset=utf-8' }
    );
    res.end(body);
}

function listenForCallback(expectedState, timeoutMs = CALLBACK_TIMEOUT_MS) {
    let settled = false;
    let resolveCode;
    let rejectCode;
    const codePromise = new Promise((resolve, reject) => {
        resolveCode = resolve;
        rejectCode = reject;
    });

    const settle = (err, code) => {
        if (settled) return;
        settled = true;
        server.close();
        if (err) {
            rejectCode(err);
            return;
        }
        resolveCode(code);
    };

    const server = http.createServer((req, res) => {
        const parsed = parseCallbackRequest(req, expectedState);
        if (!parsed) {
            res.writeHead(404).end();
            return;
        }
        writeCallbackResponse(res, parsed);
        settle(parsed.valid ? null : new Error(parsed.reason), parsed.code);
    });

    const ready = new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', () => {
            const { port } = server.address();
            resolve(`http://127.0.0.1:${port}/callback`);
        });
    });

    const timer = setTimeout(() => {
        settle(new Error('Timed out waiting for Netlify authorization.'));
    }, timeoutMs);

    codePromise.finally(() => clearTimeout(timer)).catch(() => {});
    return { ready, codePromise, close: () => server.close() };
}

async function exchangeCode({ clientId, code, verifier, redirectUri, fetchImpl }) {
    const response = await fetchImpl(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            grant_type: 'authorization_code',
            client_id: clientId,
            code,
            code_verifier: verifier,
            redirect_uri: redirectUri
        }).toString()
    });
    const data = await response.json();
    if (!response.ok || !data.access_token) {
        const msg = data.error_description || data.error;
        throw new Error(msg || 'Failed to exchange Netlify token.');
    }
    return data.access_token;
}

export async function runNetlifyPkceFlow({
    clientId = DEFAULT_CLIENT_ID,
    openExternal,
    fetchImpl = fetch
}) {
    if (!clientId)
        throw new Error('Netlify OAuth Client ID is not configured.');
    const state = base64Url(crypto.randomBytes(16));
    const { verifier, challenge } = createPkcePair();
    const listener = listenForCallback(state);
    const redirectUri = await listener.ready;
    const authUrl = new URL(AUTHORIZE_URL);
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('state', state);
    authUrl.searchParams.set('code_challenge', challenge);
    authUrl.searchParams.set('code_challenge_method', 'S256');
    await openExternal(authUrl.toString());
    const code = await listener.codePromise;
    return exchangeCode({ clientId, code, verifier, redirectUri, fetchImpl });
}

function normalizeNetlifyUser(user) {
    const username = user.slug || user.email || String(user.id);
    return {
        username,
        displayName: user.full_name || username,
        avatarUrl: user.avatar_url || '',
        accountId: String(user.id)
    };
}

export async function verifyNetlifyToken(token, { fetchImpl = fetch } = {}) {
    const response = await fetchImpl(USER_URL, {
        headers: {
            'Authorization': `Bearer ${token}`,
            'User-Agent': 'card-magician'
        }
    });
    if (!response.ok)
        throw new Error(`Netlify authentication failed (HTTP ${response.status}).`);
    return normalizeNetlifyUser(await response.json());
}
