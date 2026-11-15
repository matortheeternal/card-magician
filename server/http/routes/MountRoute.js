import Route from './Route.js';
import HttpError from '../HttpError.js';
import { resolveInside, sendFile } from '../files.js';
import { READ } from '../../access/PathPolicy.js';

export default class MountRoute extends Route {
    static match(context) {
        if (!['GET', 'HEAD'].includes(context.method) || !context.device) return null;
        return context.app.sessions.mounts(context.device.id).match(context.pathname);
    }

    async handle() {
        const target = await resolveInside(this.match.base, this.match.relative);
        if (!target) throw new HttpError(403, 'Forbidden');
        await this.app.policy.authorize(target, READ);
        await sendFile(this.context, target, {
            'Cache-Control': 'no-store',
            'Content-Security-Policy': 'sandbox'
        });
    }
}
