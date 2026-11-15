import Route from './Route.js';

const MAX_REQUEST_SIZE = 4 * 1024;

export default class PairRoute extends Route {
    static requiresDevice = false;
    static requiresTrustedOrigin = true;

    static match(context) {
        return context.method === 'POST' && context.pathname === '/api/pair';
    }

    async handle() {
        const { limiter, invitations, devices, log } = this.app;
        if (limiter.blocked)
            return this.reject(429, 'Too many attempts. Try again later.');
        const { code, name } = await this.context.readJson(MAX_REQUEST_SIZE);
        if (!await invitations.consume(code)) {
            limiter.recordFailure();
            const address = this.context.request.socket.remoteAddress;
            log.audit('pairing-failed', { address });
            return this.reject(403, 'The pairing code is invalid or has expired.');
        }
        const { device, token } = await devices.register(name);
        log.audit('device-paired', { id: device.id, name: device.name });
        this.context.setDeviceCookie(token);
        this.context.sendJson(200, { device: { id: device.id, name: device.name } });
    }

    reject(status, message) {
        this.context.sendJson(status, { error: { message } });
    }
}
