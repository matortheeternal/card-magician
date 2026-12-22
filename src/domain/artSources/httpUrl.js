const PROTOCOLS = ['http:', 'https:'];

export function httpUrl(value, base) {
    if (!value) return '';
    try {
        const url = new URL(value, base);
        return PROTOCOLS.includes(url.protocol) ? url.href : '';
    } catch {
        return '';
    }
}
