const LOOPBACK_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

function hostnameOf(url) {
    try {
        return new URL(url).hostname.toLowerCase();
    } catch {
        return null;
    }
}

export default class HostPolicy {
    constructor({ allowedHosts = [], publicUrl = '' }) {
        const allowed = allowedHosts.map(host => host.toLowerCase());
        const names = [...LOOPBACK_HOSTS, ...allowed];
        const publicHost = publicUrl && hostnameOf(publicUrl);
        if (publicHost) names.push(publicHost);
        this.hosts = new Set(names);
    }

    acceptsHost(hostHeader) {
        if (!hostHeader) return false;
        return this.hosts.has(hostnameOf(`http://${hostHeader}`));
    }

    acceptsOrigin(origin) {
        if (!origin) return false;
        return this.hosts.has(hostnameOf(origin));
    }
}
