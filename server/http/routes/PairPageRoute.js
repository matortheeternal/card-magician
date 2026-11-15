import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Route from './Route.js';
import { sendFile } from '../files.js';

const PAGES_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../pages');
const pages = { '/pair': 'pair.html', '/pair.js': 'pair.js' };

export default class PairPageRoute extends Route {
    static requiresDevice = false;

    static match(context) {
        if (!['GET', 'HEAD'].includes(context.method)) return null;
        return pages[context.pathname] ?? null;
    }

    handle() {
        return sendFile(this.context, path.join(PAGES_DIR, this.match), {
            'Cache-Control': 'no-store'
        });
    }
}
