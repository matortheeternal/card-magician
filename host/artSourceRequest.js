const PROTOCOLS = ['http:', 'https:'];
const TIMEOUT_MS = 20000;
const MAX_RESPONSE_BYTES = 20 * 1024 * 1024;

function requestUrl(url) {
    const target = new URL(url);
    if (!PROTOCOLS.includes(target.protocol))
        throw new Error(`Art sources must use http or https, not ${target.protocol}`);
    return target;
}

function requestInit({ method = 'GET', body, contentType }) {
    const init = { method, signal: AbortSignal.timeout(TIMEOUT_MS) };
    if (body === undefined) return init;
    return {
        ...init,
        body: contentType ? body : JSON.stringify(body),
        headers: { 'content-type': contentType ?? 'application/json' }
    };
}

async function readText(response) {
    const declared = Number(response.headers.get('content-length') ?? 0);
    const text = declared > MAX_RESPONSE_BYTES ? null : await response.text();
    if (text === null || text.length > MAX_RESPONSE_BYTES)
        throw new Error('The art source response is too large');
    return text;
}

function serverMessage(text) {
    try {
        return JSON.parse(text).error ?? null;
    } catch {
        return null;
    }
}

function responseError(response, text) {
    const message = serverMessage(text) ?? (text.slice(0, 200) || response.statusText);
    const error = new Error(`The art source answered ${response.status}: ${message}`);
    error.code = 'ART_SOURCE_HTTP';
    error.status = response.status;
    return error;
}

export async function requestArtSource(url, options = {}) {
    const response = await fetch(requestUrl(url), requestInit(options));
    const text = await readText(response);
    if (!response.ok) throw responseError(response, text);
    return JSON.parse(text);
}
