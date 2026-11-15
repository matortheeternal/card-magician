import http from 'node:http';
import RequestContext from './RequestContext.js';
import HttpError from './HttpError.js';
import { routes } from './routes/routes.js';

const securityHeaders = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
    'Cross-Origin-Opener-Policy': 'same-origin'
};

function findRoute(context) {
    for (const Route of routes) {
        const match = Route.match(context);
        if (match) return { Route, match };
    }
    return {};
}

export default class HttpServer {
    constructor(app) {
        this.app = app;
        this.server = http.createServer((request, response) => {
            void this.handle(request, response);
        });
    }

    listen(port, host) {
        return new Promise((resolve, reject) => {
            this.server.once('error', reject);
            this.server.listen(port, host, () => resolve(this.server.address()));
        });
    }

    close() {
        this.server.closeAllConnections();
        return new Promise(resolve => {
            this.server.close(() => resolve());
        });
    }

    async handle(request, response) {
        for (const [name, value] of Object.entries(securityHeaders))
            response.setHeader(name, value);
        try {
            const context = new RequestContext(request, response, this.app);
            await this.route(context);
        } catch (error) {
            this.fail(response, error);
        }
    }

    async route(context) {
        if (!this.app.hosts.acceptsHost(context.header('host')))
            throw new HttpError(403, 'Unrecognized host name');
        context.device = await this.app.devices.authenticate(context.deviceToken);
        const { Route, match } = findRoute(context);
        if (!Route) throw new HttpError(404, 'Not found');
        if (Route.requiresDevice && !context.device)
            throw new HttpError(401, 'This device is not paired');
        const trusted = this.app.hosts.acceptsOrigin(context.header('origin'));
        if (Route.requiresTrustedOrigin && !trusted)
            throw new HttpError(403, 'Untrusted request origin');
        await new Route(context, match).handle();
    }

    fail(response, error) {
        const status = HttpError.statusOf(error);
        if (status >= 500) this.app.log.error('Request failed', error);
        if (response.headersSent) return response.destroy();
        response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
        const message = status >= 500 ? 'Internal server error' : error.message;
        response.end(JSON.stringify({ error: { message } }));
    }
}
