const LOOPBACK_BIND_HOSTS = ['127.0.0.1', '::1', 'localhost', '0.0.0.0', '::'];

export function getBaseUrl(config) {
    if (config.publicUrl) return config.publicUrl.replace(/\/$/, '');
    const host = LOOPBACK_BIND_HOSTS.includes(config.host) ? 'localhost' : config.host;
    return `http://${host}:${config.port}`;
}

export function getPairingUrl(config, code) {
    return `${getBaseUrl(config)}/pair#code=${encodeURIComponent(code)}`;
}
