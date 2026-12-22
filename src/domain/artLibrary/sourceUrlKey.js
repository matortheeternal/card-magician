const LEADING_WWW = /^www\./;
const TRAILING_SLASHES = /\/+$/;

export function sourceUrlKey(value) {
    try {
        const url = new URL(value);
        const host = url.hostname.toLowerCase().replace(LEADING_WWW, '');
        return host + url.pathname.replace(TRAILING_SLASHES, '');
    } catch {
        return null;
    }
}
