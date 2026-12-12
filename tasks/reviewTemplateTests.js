import path from 'node:path';
import { spawn } from 'node:child_process';
import TemplateReviewStore from './templateReview/TemplateReviewStore.js';
import TemplateReviewServer from './templateReview/TemplateReviewServer.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const TEMPLATES_ROOT = path.join(ROOT, 'extensions', 'templates');

function getArgument(name) {
    const prefix = `${name}=`;
    const match = process.argv.slice(2).find(arg => arg.startsWith(prefix));
    return match ? match.slice(prefix.length) : '';
}

function parsePort() {
    const raw = getArgument('--port');
    if (!raw) return 0;
    const port = Number(raw);
    if (!Number.isInteger(port) || port < 0 || port > 65535)
        throw new Error(`Invalid port: ${raw}`);
    return port;
}

function browserCommand(url) {
    if (process.platform === 'darwin') return ['open', [url]];
    if (process.platform === 'win32') return ['cmd', ['/c', 'start', '', url]];
    return ['xdg-open', [url]];
}

function openBrowser(url) {
    const [command, args] = browserCommand(url);
    const child = spawn(command, args, { detached: true, stdio: 'ignore' });
    child.on('error', () => {});
    child.unref();
}

const templateFilter = getArgument('--template');
const port = parsePort();
const shouldOpen = !process.argv.includes('--no-open');

const store = new TemplateReviewStore(TEMPLATES_ROOT, templateFilter);
const items = await store.scan();
const server = new TemplateReviewServer(store);
const url = await server.listen(port);

const templateCount = new Set(items.map(item => item.templateId)).size;
console.log(
    `Template review server running at ${url} `
    + `(${items.length} outputs across ${templateCount} templates)`
);
console.log('Press Ctrl+C to stop.');
if (shouldOpen) openBrowser(url);

function shutdown() {
    void server.close().finally(() => process.exit(0));
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
