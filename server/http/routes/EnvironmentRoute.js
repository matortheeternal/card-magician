import Route from './Route.js';

export default class EnvironmentRoute extends Route {
    static match(context) {
        return context.method === 'GET' && context.pathname === '/api/environment';
    }

    handle() {
        this.context.sendJson(200, this.app.environment);
    }
}
