import Route from './Route.js';

export default class ApiNotFoundRoute extends Route {
    static requiresDevice = false;

    static match(context) {
        return context.pathname === '/api' || context.pathname.startsWith('/api/');
    }

    handle() {
        this.context.sendJson(404, { error: { message: 'Not found' } });
    }
}
