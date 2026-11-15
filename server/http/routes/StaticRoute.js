import Route from './Route.js';
import HttpError from '../HttpError.js';
import { resolveInside, sendFile } from '../files.js';

export default class StaticRoute extends Route {
    static requiresDevice = false;

    static match(context) {
        return ['GET', 'HEAD'].includes(context.method);
    }

    async handle() {
        const { webPath } = this.app.config;
        const target = await resolveInside(webPath, this.context.pathname);
        if (!target) throw new HttpError(404, 'Not found');
        await sendFile(this.context, target, { 'Cache-Control': 'no-cache' });
    }
}
