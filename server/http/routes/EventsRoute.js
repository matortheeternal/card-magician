import Route from './Route.js';
import { requireClientId } from '../clientId.js';

const KEEPALIVE_INTERVAL = 25 * 1000;

export default class EventsRoute extends Route {
    static match(context) {
        return context.method === 'GET' && context.pathname === '/api/events';
    }

    get clientId() {
        return requireClientId(this.context.url.searchParams.get('client'));
    }

    createStream() {
        const { response } = this.context;
        return {
            send: (type, data) => {
                response.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
            },
            end: () => response.end()
        };
    }

    async keepAlive(stream) {
        if (!await this.app.devices.isActive(this.context.device.id)) return stream.end();
        this.context.response.write(': keepalive\n\n');
    }

    handle() {
        const { device } = this.context;
        const channel = this.app.sessions.channel(device.id, this.clientId);
        this.context.response.writeHead(200, {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Accel-Buffering': 'no'
        });
        const stream = this.createStream();
        channel.attach(stream);
        const timer = setInterval(() => void this.keepAlive(stream), KEEPALIVE_INTERVAL);
        this.context.request.on('close', () => {
            clearInterval(timer);
            channel.detach(stream);
        });
    }
}
